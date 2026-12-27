/* Actual isolated PGlite only, canonical legacy SQL excerpts from repository.
 * The preflight runs as an audit role without direct legacy table grants. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {PGlite}=await import(process.env.AHA_PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const audit=read('../audits/aha_notebook_staging_readonly_preflight.sql');
const schema=read('../schema.sql'),policies=read('../policies.sql');
let passed=0;const check=async(label,fn)=>{await fn();passed++;console.log('PASS',label);};
const canonicalTable=name=>{const match=schema.match(new RegExp('create table if not exists public\\.'+name+'\\s*\\([\\s\\S]*?\\n\\);','i'));assert.ok(match,name);return match[0]};
const canonicalPolicy=name=>{const match=policies.match(new RegExp('create policy "'+name+'"[\\s\\S]*?;','i'));assert.ok(match,name);return match[0]};
async function runAudit(){
 const result=await db.exec(audit);const rows=result.find(x=>x.rows?.length)?.rows;
 assert.ok(Array.isArray(rows));const map=Object.fromEntries(rows.map(row=>[row.check_name,row.audit_status]));
 assert.equal(Object.keys(map).length,rows.length);return map;
}
async function assertGate(checkName,expected){
 const out=await runAudit();assert.equal(out[checkName],expected,JSON.stringify(out));assert.equal(out['overall'],expected==='PASS'?'READY_FOR_SEPARATE_REVIEW':'BLOCKED');return out;
}
try{
 await check('missing roles and legacy tables return blocked without SQL error',async()=>{
  const out=await runAudit();assert.equal(out.overall,'BLOCKED');assert.equal(out.required_roles_and_auth,'BLOCK');assert.equal(out.legacy_tables,'BLOCK');
 });
 await db.exec("create role authenticated;create role anon;create role audit_reader;create schema auth;create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;");
 await db.exec(canonicalTable('aha_profiles')+'\n'+canonicalTable('aha_notes'));
 await db.exec('alter table public.aha_profiles enable row level security;alter table public.aha_notes enable row level security;grant select on public.aha_profiles,public.aha_notes to authenticated;');
 for(const n of ['aha_profiles','aha_notes'])for(const op of ['select','insert','update'])await db.exec(canonicalPolicy(n+'_'+op+'_own'));
 const A='11111111-1111-4111-8111-111111111111';
 await db.query('insert into public.aha_profiles(id) values($1)',[A]);
 await db.query('insert into public.aha_notes(id,profile_id,title,text,tags) values($1,$2,$3,$4,$5::jsonb)',['old-a',A,'Synthetic title','Synthetic unchanged body',JSON.stringify(['tag','Å'])]);
 const before=(await db.query('select * from public.aha_notes')).rows;
 await check('canonical JSONB legacy and exact own SELECT pass as role denied direct data access',async()=>{
  await db.exec('set role audit_reader');
  await assert.rejects(()=>db.query('select * from public.aha_notes'));
  const searchBefore=(await db.query('show search_path')).rows[0].search_path;
  const out=await runAudit();assert.equal(out.overall,'READY_FOR_SEPARATE_REVIEW');assert.ok(Object.entries(out).filter(([k])=>k!=='overall').every(([,v])=>v==='PASS'));
  assert.equal((await db.query('show search_path')).rows[0].search_path,searchBefore);
  await db.exec('reset role');
  assert.deepEqual((await db.query('select * from public.aha_notes')).rows,before);
 });
 await check('missing auth schema usage and profile foreign key both block',async()=>{
  await db.exec('revoke usage on schema auth from authenticated');await assertGate('required_roles_and_auth','BLOCK');await db.exec('grant usage on schema auth to authenticated');
  await db.exec('alter table public.aha_notes drop constraint aha_notes_profile_id_fkey');await assertGate('legacy_profile_reference','BLOCK');
  await db.exec('alter table public.aha_notes add constraint aha_notes_profile_id_fkey foreign key(profile_id) references public.aha_profiles(id) on delete set null');
 });
 await check('missing legacy table and required column fail closed',async()=>{
  await db.exec('alter table public.aha_notes rename to aha_notes_hold');
  await assertGate('legacy_tables','BLOCK');
  await db.exec('alter table public.aha_notes_hold rename to aha_notes;alter table public.aha_notes rename column tags to tags_hold');
  await assertGate('legacy_column_contract','BLOCK');await db.exec('alter table public.aha_notes rename column tags_hold to tags');
 });
 await check('wrong JSONB type fails rather than claiming legacy compatibility',async()=>{
  await db.exec("alter table public.aha_notes alter column tags drop default;alter table public.aha_notes alter column tags type text using tags::text");
  await assertGate('legacy_column_contract','BLOCK');
  await db.exec("alter table public.aha_notes alter column tags type jsonb using tags::jsonb;alter table public.aha_notes alter column tags set default '[]'::jsonb");
 });
 await check('RLS disabled and missing authenticated SELECT both block',async()=>{
  await db.exec('alter table public.aha_notes disable row level security');await assertGate('legacy_rls','BLOCK');await db.exec('alter table public.aha_notes enable row level security;revoke select on public.aha_notes from authenticated');
  await assertGate('legacy_authenticated_select','BLOCK');await db.exec('grant select on public.aha_notes to authenticated');
 });
 await check('extra permissive SELECT or public policy blocks',async()=>{
  await db.exec('create policy overly_broad on public.aha_notes for select to authenticated using (true)');await assertGate('legacy_select_owner_policy','BLOCK');await db.exec('drop policy overly_broad on public.aha_notes');
  await db.exec('create policy public_insert on public.aha_notes for insert to public with check (true)');await assertGate('legacy_no_public_policy','BLOCK');await db.exec('drop policy public_insert on public.aha_notes');
 });
 await check('anonymous column-level SELECT blocks; revoke permits review',async()=>{
  await db.exec('grant select(title) on public.aha_notes to anon');await assertGate('legacy_no_anon_select','BLOCK');await db.exec('revoke select(title) on public.aha_notes from anon');assert.equal((await runAudit()).overall,'READY_FOR_SEPARATE_REVIEW');
 });
 await check('partial collision and applied candidate both forbid accidental reapply',async()=>{
  await db.exec('create table public.aha_notebook_workspaces_v1(id int)');await assertGate('new_notebook_objects_absent','BLOCK');await db.exec('drop table public.aha_notebook_workspaces_v1');
  await db.exec(read('../aha-notebook-workspace-staging-v1.sql'));await assertGate('new_notebook_objects_absent','BLOCK');
  assert.deepEqual((await db.query('select * from public.aha_notes')).rows,before);
 });
 console.log('Total',passed);
}finally{await db.close();}

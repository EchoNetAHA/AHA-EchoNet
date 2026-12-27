import assert from 'node:assert/strict';
import fs from 'node:fs';
const {PGlite}=await import(process.env.AHA_PGLITE_MODULE || '@electric-sql/pglite');
const db=new PGlite();
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const workspace=(ownerId,extra={})=>({schema:'aha-notebook-workspace-v1',version:1,ownerId,notebooks:[],folders:[],documents:[],history:[],...extra});
let passed=0;
const check=async(label,fn)=>{await fn();passed++;console.log('PASS',label);};
const switchUser=async(id,role='authenticated')=>{
  await db.exec('reset role; set role '+role);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
};
const expectRejected=async(fn)=>assert.rejects(fn);
const insert=(id,state,revision=1)=>db.query(
  'insert into public.aha_notebook_workspaces_v1(profile_id,revision,workspace) values($1,$2,$3::jsonb) returning revision',
  [id,revision,JSON.stringify(state)]);
const save=(id,expected,state)=>db.query(
  'update public.aha_notebook_workspaces_v1 set revision=$2+1,workspace=$3::jsonb where profile_id=$1 and revision=$2 returning revision',
  [id,expected,JSON.stringify(state)]);
try{
  await db.exec(`create role authenticated;create role anon;create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated,anon;
    create table public.aha_profiles(id uuid primary key);
    create table public.aha_notes(id text primary key,profile_id uuid references public.aha_profiles(id) on delete set null,title text,text text);
    insert into public.aha_profiles values('${a}'),('${b}');
    insert into public.aha_notes values('legacy-a','${a}','Tidligere notat','Original tekst');`);
  await db.exec(fs.readFileSync(new URL('../aha-notebook-workspace-staging-v1.sql',import.meta.url),'utf8'));
  await switchUser(a);
  await check('own workspace initial revision',async()=>assert.equal(Number((await insert(a,workspace(a))).rows[0].revision),1));
  await check('owner CAS updates and exact previous revision archived',async()=>{
    const newState=workspace(a,{notebooks:[{id:'book',title:'Min notatbok'}]});
    assert.equal(Number((await save(a,1,newState)).rows[0].revision),2);
    assert.equal((await save(a,1,workspace(a))).rows.length,0);
    const revisions=await db.query('select revision,workspace from public.aha_notebook_workspace_revisions_v1 where profile_id=$1',[a]);
    assert.equal(revisions.rows.length,1);assert.deepEqual(revisions.rows[0].workspace,workspace(a));
  });
  await check('wrong/foreign owner blocked',async()=>{
    await expectRejected(()=>insert(b,workspace(b)));
    await expectRejected(()=>save(a,2,{...workspace(a),documents:null}));
    await expectRejected(()=>save(a,2,{...workspace(a),version:2}));
    await expectRejected(()=>save(a,2,workspace(b)));
    await expectRejected(()=>save(a,2,workspace(a,{documents:[{ownerId:b,visibility:'private',schema:'aha-notebook-document-v1'}]})));
  });
  await check('owner cannot fake revision or mutate history',async()=>{
    await expectRejected(()=>db.query('update public.aha_notebook_workspaces_v1 set revision=8 where profile_id=$1',[a]));
    await expectRejected(()=>db.query("update public.aha_notebook_workspace_revisions_v1 set workspace='{}' where profile_id=$1",[a]));
    await expectRejected(()=>db.query("insert into public.aha_notebook_workspace_revisions_v1(profile_id,revision,workspace) values($1,9,$2::jsonb)",[a,JSON.stringify(workspace(a))]));
    await expectRejected(()=>db.query('delete from public.aha_notebook_workspaces_v1 where profile_id=$1',[a]));
    await expectRejected(()=>db.query('delete from public.aha_notebook_workspace_revisions_v1 where profile_id=$1',[a]));
  });
  await switchUser(b);
  await check('separate owner cannot read or write A',async()=>{
    assert.equal((await db.query('select * from public.aha_notebook_workspaces_v1 where profile_id=$1',[a])).rows.length,0);
    assert.equal((await db.query('select * from public.aha_notebook_workspace_revisions_v1 where profile_id=$1',[a])).rows.length,0);
    assert.equal((await save(a,2,workspace(b))).rows.length,0);
    await expectRejected(()=>insert(b,workspace(b),2));
    assert.equal(Number((await insert(b,workspace(b))).rows[0].revision),1);
  });
  await switchUser('', 'anon');
  await check('anon denied',async()=>expectRejected(()=>db.query('select * from public.aha_notebook_workspaces_v1')));
  await db.exec('reset role');
  await check('legacy notes untouched',async()=>assert.equal((await db.query("select text from public.aha_notes where id='legacy-a'")).rows[0].text,'Original tekst'));
  console.log('Total',passed);
}finally{await db.close()}

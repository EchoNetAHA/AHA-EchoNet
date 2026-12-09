import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createAhaSimulationVerifier} from '../server/ahaBildefabrikkenAuth.mjs';
import {createBildefabrikkenSimulation} from '../server/ahaBildefabrikkenSimulation.mjs';
import {createAhaRemoteSimulationClient} from '../js/ahaBildefabrikkenSimulation.mjs';
const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const token='abcdefghijk.abcdefghijkl.abcdefghijk';
const key='sb_publishable_fixture';
test('verified Auth response must match exact operator, not user metadata',async()=>{
 let user={id,role:'authenticated',is_anonymous:false},calls=0;
 const verify=createAhaSimulationVerifier({publicKey:key,operatorId:id,fetchImpl:async(url,opts)=>{
  calls++;assert.equal(url,'https://wshmybqyksrwkawqleiz.supabase.co/auth/v1/user');assert.equal(opts.headers.Authorization,'Bearer '+token);assert.equal(opts.redirect,'error');
  return new Response(JSON.stringify(user));
 }});
 assert.equal(await verify(token),true);
 user={id:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',role:'authenticated',user_metadata:{id}};
 assert.equal(await verify(token),false);
 user={id,role:'authenticated',is_anonymous:true};assert.equal(await verify(token),false);
 assert.equal(await verify('invalid'),false);assert.equal(calls,3);
});
test('rejects privileged keys, invalid configuration and Auth outages',async()=>{
 assert.throws(()=>createAhaSimulationVerifier({publicKey:'sb_secret_fixture',operatorId:id}));
 assert.throws(()=>createAhaSimulationVerifier({publicKey:key,operatorId:'invalid'}));
 const v=createAhaSimulationVerifier({publicKey:key,operatorId:id,fetchImpl:async()=>{throw Error('offline')}});
 assert.equal(await v(token),false);
});
test('remote simulation accepts only verified operator and explicit browser origin',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'aha-bf-remote-'));let service;
 try{
  service=await createBildefabrikkenSimulation({directory,verifyOperator:async t=>t===token,allowedOrigin:'https://paradispartiet.github.io'});
  await new Promise(ok=>service.server.listen(0,'127.0.0.1',ok));
  const base='http://127.0.0.1:'+service.server.address().port+'/bildefabrikken/simulation/jobs';
  const origin='https://paradispartiet.github.io';
  const call=(headers,method='GET')=>fetch(base,{method,headers});
  assert.equal((await call({Origin:'https://other.example',Authorization:'Bearer '+token})).status,403);
  assert.equal((await call({Origin:origin})).status,401);
  const r=await call({Origin:origin,Authorization:'Bearer '+token});
  assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),origin);
  assert.equal((await r.json()).productionEnabled,false);
  assert.equal((await call({Origin:origin},'OPTIONS')).status,204);
 }finally{await service?.close();await rm(directory,{recursive:true,force:true});}
});
test('remote client sends current session only to deployment-owned HTTPS origin',async()=>{
 let current=token,calls=[];
 const client=createAhaRemoteSimulationClient({deploymentOrigin:'https://staging.example',sessionProvider:async()=>({access_token:current}),fetchImpl:async(url,opts)=>{
  calls.push({url,token:opts.headers.Authorization,redirect:opts.redirect,credentials:opts.credentials});
  return new Response(JSON.stringify({mode:'simulation',productionEnabled:false,jobs:[]}));
 }});
 await client.list();current='abcdefghijk.abcdefghijkl.abcdefghijz';await client.list();
 assert.deepEqual(calls.map(c=>c.url),Array(2).fill('https://staging.example/bildefabrikken/simulation/jobs'));
 assert.notEqual(calls[0].token,calls[1].token);assert.equal(calls[0].redirect,'error');assert.equal(calls[0].credentials,'omit');
 current=null;await assert.rejects(client.list());assert.equal(calls.length,2);
 for(const deploymentOrigin of ['http://staging.example','https://staging.example/path','https://user:pass@staging.example','https://staging.example?x=1'])assert.throws(()=>createAhaRemoteSimulationClient({deploymentOrigin,sessionProvider:async()=>null}));
});

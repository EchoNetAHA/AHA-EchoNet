import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {runPublicFulltextPilot} from "../scripts/run-aha-public-fulltext-pilot.mjs";
import {previewArchivedTranslation,runArchivedTranslationRound,exportArchivedTranslationDrafts} from "../scripts/run-aha-archived-translation-round.mjs";
const xml='<article xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta><article-id pub-id-type="doi">10.1186/s12889-024-17973-5</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license xlink:href="https://creativecommons.org/licenses/by/4.0/"/></permissions></article-meta></front><body><sec><title>Results</title><p>First synthetic paragraph for a local translation test.</p><p>Second synthetic paragraph for a local translation test.</p></sec></body></article>';
test("archived translation reopens a pinned pilot, resumes across rounds and rejects altered receipt",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-archived-translation-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 let sourceCalls=0,translationCalls=0;
 const report=await runPublicFulltextPilot({directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,fetcher:async url=>{sourceCalls++;const r=new Response(xml,{headers:{"content-type":"application/xml"}});Object.defineProperty(r,"url",{value:url});return r;}});
 assert.equal(report.status,"fulltext_ready_for_factual_review");assert.equal(report.blockCount,2);
 const archiveOptions={directory,expectedReport:report,translatorRef:"synthetic-local-adapter",reviewRef:"synthetic-plan",operatorApproved:true};
 const p=await previewArchivedTranslation(archiveOptions);assert.equal(p.status,"awaiting_archived_translation_approval");assert.equal(p.sourceRequests,0);
 const args={archiveOptions,approvalDigest:p.approvalDigest,draftFilename:join(directory,"drafts.sqlite"),operatorApproved:true,localAdapterApproved:true,maxBlocks:1,translateLocal:async b=>{translationCalls++;return {norwegianText:"Syntetisk utkast "+translationCalls+".",norwegianSection:b.originalSection.map(()=>"Resultater")};}};
 assert.equal((await runArchivedTranslationRound(args)).status,"pending");
 assert.equal((await runArchivedTranslationRound(args)).status,"drafts_ready");
 assert.equal((await runArchivedTranslationRound(args)).processed,0);
 assert.equal(translationCalls,2);assert.equal(sourceCalls,1);
 const d=await exportArchivedTranslationDrafts(args);assert.equal(d.status,"drafts_awaiting_review");assert.equal(d.completed,2);assert.equal(d.publicationAllowed,false);
 assert.equal((await runArchivedTranslationRound({...args,archiveOptions:{...archiveOptions,expectedReport:{...report,receipt:{...report.receipt,sha256:"0".repeat(64)}}}})).status,"blocked");
 assert.equal(translationCalls,2);
});

import {runPersistentTranslation} from "../scripts/run-aha-persistent-translation.mjs";
import {writeFile,chmod} from "node:fs/promises";
test("persistent private translation CLI retains drafts and rejects changed plan",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-persistent-translation-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 const report=await runPublicFulltextPilot({directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,fetcher:async url=>{const r=new Response(xml,{headers:{"content-type":"application/xml"}});Object.defineProperty(r,"url",{value:url});return r;}});
 await writeFile(join(directory,"verified-report.json"),JSON.stringify(report),{mode:0o600});
 for(const name of ["targeted-discovery.sqlite","fulltext.sqlite"])await chmod(join(directory,name),0o600);
 const imageId="sha256:"+"a".repeat(64);let calls=0;
 const args={directory,imageId,operatorApproved:true,maxBlocks:1,adapterFactory:()=>async b=>{calls++;return {norwegianText:"Syntetisk norsk utkast.",norwegianSection:b.originalSection.map(()=>"Resultater")};}};
 const p=await runPersistentTranslation({...args,action:"plan"});assert.equal(p.status,"awaiting_translation_approval");
 const opts={...args,approvalDigest:p.approvalDigest};
 const prev=process.umask(0o077);
 try{
 assert.equal((await runPersistentTranslation({...opts,action:"round",approvalDigest:"0".repeat(64)})).status,"blocked");
 assert.equal((await runPersistentTranslation({...opts,action:"round"})).status,"pending");
 assert.equal((await runPersistentTranslation({...opts,action:"round"})).status,"drafts_ready");
 assert.equal((await runPersistentTranslation({...opts,action:"round"})).processed,0);
 const a=await runPersistentTranslation({...opts,action:"export"}),b=await runPersistentTranslation({...opts,action:"export"});
 assert.equal(a.status,"private_drafts_exported");assert.deepEqual(a,b);assert.equal(calls,2);
 }finally{process.umask(prev);}
});

import {initializePrivateResearchArchive} from "../scripts/init-aha-private-research-archive.mjs";
import {mkdir} from "node:fs/promises";
test("private archive initialization retains a verified archive and never reacquires a held directory",async t=>{
 const root=await mkdtemp(join(tmpdir(),"aha-private-init-"));t.after(()=>rm(root,{recursive:true,force:true}));
 const fixtureDir=join(root,"fixture"),privateRoot=join(root,"storage"),heldRoot=join(root,"held");
 await mkdir(privateRoot,{mode:0o700});await mkdir(heldRoot,{mode:0o700});
 const envelope='<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/"><GetRecord><record><header><identifier>oai:pubmedcentral.nih.gov:10865713</identifier></header><metadata>'+xml.replace("<article ","<article xmlns=\"\" ")+'</metadata></record></GetRecord></OAI-PMH>';
 const response=async url=>{const r=new Response(envelope,{headers:{"content-type":"text/xml"}});Object.defineProperty(r,"url",{value:url});return r;};
 const expectedReport=await runPublicFulltextPilot({directory:fixtureDir,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,provider:"ncbi-pmc-oai",fetcher:response});
 assert.equal(expectedReport.status,"fulltext_ready_for_factual_review");assert.equal(expectedReport.blockCount,2);
 let calls=0;const opts={privateRoot,expectedReport,operatorApproved:true,fetcher:async url=>{calls++;return response(url);}};
 const prev=process.umask(0o077);
 try{
 assert.equal((await initializePrivateResearchArchive({...opts,operatorApproved:false})).status,"blocked");assert.equal(calls,0);
 const a=await initializePrivateResearchArchive(opts);assert.equal(a.status,"private_archive_initialized");assert.equal(a.sourceRequests,1);
 const b=await initializePrivateResearchArchive(opts);assert.equal(b.status,"existing_private_archive_verified");assert.equal(b.sourceRequests,0);assert.equal(calls,1);
 const plan=await runPersistentTranslation({directory:join(privateRoot,"PMC10865713"),imageId:"sha256:"+"a".repeat(64),action:"plan",operatorApproved:true});
 assert.equal(plan.status,"awaiting_translation_approval");assert.equal(plan.total,2);
 await mkdir(join(heldRoot,"PMC10865713"),{mode:0o700});
 assert.equal((await initializePrivateResearchArchive({...opts,privateRoot:heldRoot})).reason,"existing_archive_requires_reconciliation");
 assert.equal(calls,1);
 assert.equal((await initializePrivateResearchArchive({...opts,expectedReport:{...expectedReport,anchors:expectedReport.anchors.slice(0,1)}})).status,"blocked");assert.equal(calls,1);
 }finally{process.umask(prev);}
});

import {encryptedResearchBackup} from "../scripts/aha-encrypted-research-backup.mjs";
import {readFile,lstat} from "node:fs/promises";
test("encrypted complete archive restores exact drafts with no new calls and rejects tampering",async t=>{
 const root=await mkdtemp(join(tmpdir(),"aha-encrypted-backup-"));t.after(()=>rm(root,{recursive:true,force:true}));
 const directory=join(root,"source"),restored=join(root,"restored"),backupFile=join(root,"archive.aha");
 await mkdir(directory,{mode:0o700});
 const prev=process.umask(0o077);
 try{
 let calls=0;
 const report=await runPublicFulltextPilot({directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,fetcher:async url=>{const r=new Response(xml,{headers:{"content-type":"application/xml"}});Object.defineProperty(r,"url",{value:url});return r;}});
 await writeFile(join(directory,"verified-report.json"),JSON.stringify(report),{mode:0o600});
 const imageId="sha256:"+"b".repeat(64),args={directory,imageId,operatorApproved:true,adapterFactory:()=>async b=>{calls++;return {norwegianText:"Syntetisk norsk tekst.",norwegianSection:b.originalSection.map(()=>"Resultater")};}};
 const plan=await runPersistentTranslation({...args,action:"plan"});assert.equal(plan.status,"awaiting_translation_approval");
 assert.equal((await runPersistentTranslation({...args,action:"round",approvalDigest:plan.approvalDigest})).status,"drafts_ready");
 const d=await runPersistentTranslation({...args,action:"export",approvalDigest:plan.approvalDigest});
 const opts={directory,backupFile,imageId,keyHex:"a".repeat(64),operatorApproved:true};
 const saved=await encryptedResearchBackup({...opts,action:"save"});assert.equal(saved.status,"encrypted_backup_saved");assert.equal(saved.draftDigest,d.draftDigest);
 const raw=await readFile(backupFile);assert.ok(!raw.includes(Buffer.from("Syntetisk norsk tekst.")));assert.equal((await lstat(backupFile)).mode&0o077,0);
 assert.equal((await encryptedResearchBackup({...opts,action:"restore",directory:restored,keyHex:"b".repeat(64)})).status,"blocked");
 const restoredResult=await encryptedResearchBackup({...opts,action:"restore",directory:restored});assert.equal(restoredResult.status,"encrypted_backup_restored");assert.equal(restoredResult.draftDigest,saved.draftDigest);assert.equal(restoredResult.sourceSha256,saved.sourceSha256);
 const replay=await runPersistentTranslation({...args,directory:restored,action:"round",approvalDigest:plan.approvalDigest});assert.equal(replay.processed,0);assert.equal(calls,2);
 assert.equal((await encryptedResearchBackup({...opts,action:"restore",directory:restored})).status,"blocked");
 const corrupt=join(root,"corrupt.aha");raw[raw.length-1]^=1;await writeFile(corrupt,raw,{mode:0o600});
 assert.equal((await encryptedResearchBackup({...opts,action:"restore",backupFile:corrupt,directory:join(root,"bad")})).status,"blocked");
 }finally{process.umask(prev);}
});

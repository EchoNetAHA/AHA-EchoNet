import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {runPublicFulltextPilot} from "../scripts/run-aha-public-fulltext-pilot.mjs";
const doi="10.1186/s12889-024-17973-5",pmcid="PMC10865713";
const response=(url,body,type)=>{const r=new Response(body,{headers:{"content-type":type}});Object.defineProperty(r,"url",{value:url});return r;};
test("targeted article acquisition uses actual licensed archive and zero-call replay",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-public-fulltext-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 let calls=0;
 const fetcher=async(url,opts)=>{
  calls++;assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");
  if(calls===1){assert.equal(new URL(url).origin,"https://api.crossref.org");return response(url,JSON.stringify({status:"ok","message-type":"work-list",message:{items:[{DOI:doi,title:["Synthetic metadata"]}]}}),"application/json");}
  if(calls===2)return response(url,JSON.stringify({resultList:{result:[{doi,pmcid,isOpenAccess:"Y"}]}}),"application/json");
  assert.ok(url.endsWith("/"+pmcid+"/fullTextXML"));
  return response(url,'<article xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license xlink:href="https://creativecommons.org/licenses/by/4.0/"/></permissions></article-meta></front><body><p>Only a synthetic paragraph used for this offline test.</p></body></article>',"application/xml");
 };
 const a=await runPublicFulltextPilot({directory,fetcher,approved:true});
 assert.equal(a.status,"fulltext_ready_for_factual_review");assert.equal(a.sourceRequests,3);assert.equal(a.blockCount,1);assert.equal(a.receipt.license,"CC-BY-4.0");assert.equal(a.verifiedObservations,0);
 const b=await runPublicFulltextPilot({directory,fetcher,approved:true});assert.equal(b.sourceRequests,0);assert.equal(calls,3);assert.deepEqual(b.receipt,a.receipt);assert.deepEqual(b.anchors,a.anchors);
});

test("recovered real metadata skips Crossref and reports a bounded license diagnostic",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-public-fulltext-restored-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 let calls=0;
 const fetcher=async(url,opts)=>{
  calls++;assert.equal(new URL(url).origin,"https://www.ebi.ac.uk");assert.equal(opts.redirect,"error");
  if(calls===1)return response(url,JSON.stringify({resultList:{result:[{doi,pmcid,isOpenAccess:"Y"}]}}),"application/json");
  return response(url,'<article><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id></article-meta></front><body><p>Synthetic data only, not licensed article text.</p></body></article>',"application/xml");
 };
 const a=await runPublicFulltextPilot({directory,fetcher,approved:true,restoreVerifiedPilot:true});
 assert.equal(a.status,"fulltext_held");assert.equal(a.sourceRequests,2);assert.equal(a.failureStage,"xml_identity_license");assert.equal(a.failureCode,"jats_missing_or_conflicting_license");assert.equal(a.checkpoint.candidates.length,4);
 const b=await runPublicFulltextPilot({directory,fetcher,approved:true,restoreVerifiedPilot:true});assert.equal(b.status,"fulltext_held");assert.equal(b.sourceRequests,0);assert.equal(calls,2);
});

test("transport diagnostics classify timeout and DNS without exposing raw errors or retrying held records",async t=>{
 for(const [error,expected] of [[new DOMException("private timeout details","TimeoutError"),"network_timeout"],[new TypeError("private transport details",{cause:{code:"EAI_AGAIN"}}),"network_dns"]]){
  const directory=await mkdtemp(join(tmpdir(),"aha-fulltext-transport-"));t.after(()=>rm(directory,{recursive:true,force:true}));
  let calls=0;
  const fetcher=async()=>{calls++;throw error;};
  const a=await runPublicFulltextPilot({directory,fetcher,approved:true,restoreVerifiedPilot:true});
  assert.equal(a.status,"fulltext_held");assert.equal(a.sourceRequests,1);assert.equal(a.failureStage,"oa_metadata");assert.equal(a.failureCode,expected);assert.equal(a.publicationAllowed,false);assert.equal(a.modelCalls,0);
  assert.ok(!JSON.stringify(a).includes("private"));
  const b=await runPublicFulltextPilot({directory,fetcher,approved:true,restoreVerifiedPilot:true});
  assert.equal(b.status,"fulltext_held");assert.equal(b.sourceRequests,0);assert.equal(calls,1);
 }
});

test("pinned reviewed PMC identity needs one XML request, preserves license and zero-call replay",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-pinned-fulltext-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 let calls=0;
 const fetcher=async(url,opts)=>{
  calls++;assert.equal(url,"https://www.ebi.ac.uk/europepmc/webservices/rest/"+pmcid+"/fullTextXML");assert.equal(opts.redirect,"error");
  return response(url,'<article xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license xlink:href="https://creativecommons.org/licenses/by/4.0/"/></permissions></article-meta></front><body><p>Synthetic paragraph used only for regression testing.</p></body></article>',"application/xml");
 };
 const options={directory,fetcher,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true};
 const a=await runPublicFulltextPilot(options);assert.equal(a.status,"fulltext_ready_for_factual_review");assert.equal(a.sourceRequests,1);assert.equal(a.receipt.pmcid,pmcid);assert.equal(a.publicationAllowed,false);
 const b=await runPublicFulltextPilot(options);assert.equal(b.sourceRequests,0);assert.equal(calls,1);assert.deepEqual(a.anchors,b.anchors);
});
test("pinned path rejects a mismatched PMC identity",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-pinned-wrong-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 const fetcher=async url=>response(url,'<article xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">12345</article-id><permissions><license xlink:href="https://creativecommons.org/licenses/by/4.0/"/></permissions></article-meta></front><body><p>Synthetic paragraph used only for regression testing.</p></body></article>',"application/xml");
 const a=await runPublicFulltextPilot({directory,fetcher,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true});assert.equal(a.status,"fulltext_held");assert.equal(a.sourceRequests,1);assert.equal(a.failureCode,"jats_pmc_identity");assert.equal(a.publicationAllowed,false);
});

test("explicit NCBI OAI provider archives original envelope and replays without a new call",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-oai-fulltext-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 let calls=0;
 const article='<article xmlns="" xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license xlink:href="https://creativecommons.org/licenses/by/4.0/"/></permissions></article-meta></front><body><p>Synthetic paragraph used only for regression testing.</p></body></article>';
 const wrap=(id,xml)=>'<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/"><GetRecord><record><header><identifier>oai:pubmedcentral.nih.gov:'+id+'</identifier></header><metadata>'+xml+'</metadata></record></GetRecord></OAI-PMH>';
 const options={directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,provider:"ncbi-pmc-oai",fetcher:async(url,opts)=>{calls++;assert.equal(url,"https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/?verb=GetRecord&identifier=oai:pubmedcentral.nih.gov:10865713&metadataPrefix=pmc");assert.equal(opts.redirect,"error");return response(url,wrap("10865713",article),"text/xml");}};
 const a=await runPublicFulltextPilot(options);assert.equal(a.status,"fulltext_ready_for_factual_review");assert.equal(a.sourceRequests,1);assert.equal(a.receipt.provider,"ncbi-pmc-oai");assert.equal(a.publicationAllowed,false);
 const b=await runPublicFulltextPilot(options);assert.equal(b.sourceRequests,0);assert.equal(calls,1);assert.deepEqual(b.receipt,a.receipt);assert.deepEqual(b.anchors,a.anchors);
 const nsDir=await mkdtemp(join(tmpdir(),"aha-oai-ns-"));t.after(()=>rm(nsDir,{recursive:true,force:true}));
 const nsArticle=article.replace('xmlns=""','xmlns="https://jats.nlm.nih.gov/ns/archiving/1.2/"');
 const nsOptions={...options,directory:nsDir,fetcher:async url=>response(url,wrap("10865713",nsArticle),"text/xml")};
 const nsResult=await runPublicFulltextPilot(nsOptions);
 assert.equal(nsResult.status,"fulltext_ready_for_factual_review");assert.equal(nsResult.blockCount,1);assert.deepEqual(nsResult.anchors,a.anchors);
 const nsReplay=await runPublicFulltextPilot(nsOptions);assert.equal(nsReplay.sourceRequests,0);assert.deepEqual(nsReplay.receipt,nsResult.receipt);
 // PMC's ALI and legacy license-p URI representations.
 const oldLicense='<license xlink:href="https://creativecommons.org/licenses/by/4.0/"/>';
 const modernLicense='<license xmlns:ali="http://www.niso.org/schemas/ali/1.0/"><ali:license_ref>https://creativecommons.org/licenses/by/4.0/</ali:license_ref><license-p><ext-link xlink:href="https://creativecommons.org/licenses/by/4.0/">License</ext-link></license-p></license>';
 const legacyLicense='<license><license-p><ext-link xlink:href="http://creativecommons.org/licenses/by/4.0/">License</ext-link></license-p></license>';
 for(const license of [modernLicense,legacyLicense]){
  const dir=await mkdtemp(join(tmpdir(),"aha-oai-license-"));t.after(()=>rm(dir,{recursive:true,force:true}));
  const r=await runPublicFulltextPilot({...options,directory:dir,fetcher:async url=>response(url,wrap("10865713",nsArticle.replace(oldLicense,license)),"text/xml")});
  assert.equal(r.status,"fulltext_ready_for_factual_review");assert.equal(r.receipt.license,"CC-BY-4.0");assert.equal(r.publicationAllowed,false);
 }
 for(const [xml,code] of [[wrap("10865713",nsArticle.replace(oldLicense,modernLicense.replace("<license xmlns:ali=",'<license xlink:href="https://creativecommons.org/publicdomain/zero/1.0/" xmlns:ali='))),"jats_missing_or_conflicting_license"],[wrap("10865713",nsArticle.replace(oldLicense,'<license><license-p>Free to read</license-p></license>')),"jats_missing_or_conflicting_license"],[wrap("10865713",nsArticle.replace(oldLicense,modernLicense.replace("<ali:license_ref>",'<ali:license_ref start_date="2099-01-01">'))),"jats_unsupported_license"],[wrap("10865713",nsArticle.replace("https://jats.nlm.nih.gov/ns/archiving/1.2/","https://invalid.example/")),"jats_article_root"],[wrap("10865713",nsArticle.replace("<front>",'<front xmlns="">')),"jats_article_root"],[wrap("12345",article),"jats_oai_envelope"],[wrap("10865713",article.replace("creativecommons.org/licenses/by/4.0/","creativecommons.org/licenses/by-nc/4.0/")),"jats_unsupported_license"]]){
  const badDir=await mkdtemp(join(tmpdir(),"aha-oai-reject-"));t.after(()=>rm(badDir,{recursive:true,force:true}));
  const r=await runPublicFulltextPilot({...options,directory:badDir,fetcher:async url=>response(url,xml,"text/xml")});
  assert.equal(r.status,"fulltext_held");assert.equal(r.failureCode,code);assert.equal(r.publicationAllowed,false);
 }
});

test("license rejection returns only bounded machine-readable diagnostic and stays held",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-license-diagnostic-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 const article='<article xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license xlink:href="https://creativecommons.org/licenses/by-nc/4.0/"><license-p><ext-link xlink:href="https://example.invalid/private-token?secret=1">private prose</ext-link></license-p></license></permissions></article-meta></front><body><p>Synthetic private prose never in diagnostics.</p></body></article>';
 let calls=0;
 const opts={directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,fetcher:async url=>{calls++;return response(url,article,"application/xml");}};
 const a=await runPublicFulltextPilot(opts);
 assert.equal(a.status,"fulltext_held");assert.equal(a.failureCode,"jats_unsupported_license");assert.equal(a.publicationAllowed,false);assert.equal(a.licenseDiagnostic.count,1);
 assert.deepEqual(a.licenseDiagnostic.entries[0].href,{kind:"cc_uri",uri:"https://creativecommons.org/licenses/by-nc/4.0/"});
 assert.equal(a.licenseDiagnostic.entries[0].links[0].kind,"other");assert.match(a.licenseDiagnostic.entries[0].links[0].sha256,/^[0-9a-f]{64}$/);
 assert.ok(!JSON.stringify(a.licenseDiagnostic).includes("private"));assert.ok(!JSON.stringify(a.licenseDiagnostic).includes("secret"));
 const b=await runPublicFulltextPilot(opts);assert.equal(b.sourceRequests,0);assert.equal(calls,1);
});

test("article CC BY grant and explicitly scoped CC0 data waiver remain distinct",async t=>{
 const make=(aliAttrs,clause)=>'<article xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:ali="http://www.niso.org/schemas/ali/1.0/"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license><ali:license_ref '+aliAttrs+'>https://creativecommons.org/licenses/by/4.0/</ali:license_ref><license-p><ext-link xlink:href="https://creativecommons.org/licenses/by/4.0/">Article license</ext-link>. '+clause+'</license-p></license></permissions></article-meta></front><body><p>Synthetic paragraph used only for regression testing.</p></body></article>';
 const cc0='<ext-link xlink:href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</ext-link>';
 const valid='Public Domain Dedication waiver ('+cc0+') applies to the data.';
 for(const [attrs,clause,expected] of [['start_date="2024-02-01"',valid,null],['ali:start_date="2024-02-01"',valid,null],['applies_to="vor"',valid,null],['',valid,null],['','Another license '+cc0,'jats_missing_or_conflicting_license'],['start_date="2099-01-01"',valid,'jats_unsupported_license'],['applies_to="am"',valid,'jats_unsupported_license'],['end_date="2024-02-01"',valid,'jats_unsupported_license']]){
  const directory=await mkdtemp(join(tmpdir(),"aha-data-waiver-"));t.after(()=>rm(directory,{recursive:true,force:true}));
  let calls=0;
  const opts={directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,fetcher:async url=>{calls++;return response(url,make(attrs,clause),"application/xml");}};
  const a=await runPublicFulltextPilot(opts);assert.equal(a.publicationAllowed,false);assert.equal(a.sourceRequests,1);
  if(expected){assert.equal(a.status,"fulltext_held");assert.equal(a.failureCode,expected);}
  else {assert.equal(a.status,"fulltext_ready_for_factual_review");assert.equal(a.receipt.license,"CC-BY-4.0");}
  const b=await runPublicFulltextPilot(opts);assert.equal(b.sourceRequests,0);assert.equal(calls,1);
 }
});

test("ALI diagnostics name rejected attributes without disclosing arbitrary values",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-ali-attr-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 const article='<article xmlns:ali="http://www.niso.org/schemas/ali/1.0/"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license><ali:license_ref specific-use="private-value" start_date="2024-02-01">https://creativecommons.org/licenses/by/4.0/</ali:license_ref></license></permissions></article-meta></front><body><p>Synthetic paragraph used only for regression testing.</p></body></article>';
 const a=await runPublicFulltextPilot({directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,fetcher:async url=>response(url,article,"application/xml")});
 assert.equal(a.status,"fulltext_held");assert.equal(a.publicationAllowed,false);
 assert.equal(a.licenseDiagnostic.reason,"ali_attribute_not_allowed");
 const attrs=a.licenseDiagnostic.entries[0].aliDetails[0].attributes;
 assert.equal(attrs[0].name,"specific-use");assert.match(attrs[0].sha256,/^[a-f0-9]{64}$/);
 assert.deepEqual(attrs[1],{name:"start_date",value:"2024-02-01"});
 assert.ok(!JSON.stringify(a).includes("private-value"));
});

test("license diagnostics identify scoped data waiver without allowing arbitrary ALI attributes",async t=>{
 const directory=await mkdtemp(join(tmpdir(),"aha-ali-scope-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 const article='<article xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:ali="http://www.niso.org/schemas/ali/1.0/"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license><ali:license_ref content-type="synthetic-unknown">https://creativecommons.org/licenses/by/4.0/</ali:license_ref><license-p>Public Domain Dedication waiver (<ext-link xlink:href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</ext-link>) applies to the data.</license-p></license></permissions></article-meta></front><body><p>Synthetic paragraph used only for regression testing.</p></body></article>';
 const a=await runPublicFulltextPilot({directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,fetcher:async url=>response(url,article,"application/xml")});
 assert.equal(a.status,"fulltext_held");assert.equal(a.publicationAllowed,false);assert.equal(a.licenseDiagnostic.reason,"ali_attribute_not_allowed");assert.equal(a.licenseDiagnostic.entries[0].dataWaiverScoped,true);
 assert.equal(a.licenseDiagnostic.entries[0].aliDetails[0].attributes[0].name,"content-type");assert.ok(!JSON.stringify(a).includes("synthetic-unknown"));
});

test("observed PMC text-mining annotations require corroborated CC BY and scoped data waiver",async t=>{
 const base='<article xmlns="https://jats.nlm.nih.gov/ns/archiving/1.2/" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:ali="http://www.niso.org/schemas/ali/1.0/"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license><ali:license_ref content-type="ccbylicense" specific-use="textmining">https://creativecommons.org/licenses/by/4.0/</ali:license_ref><license-p><ext-link xlink:href="https://creativecommons.org/licenses/by/4.0/">Article license</ext-link>. Public Domain Dedication waiver (<ext-link xlink:href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</ext-link>) applies to the data.</license-p></license></permissions></article-meta></front><body><p>Synthetic paragraph used only for regression testing.</p></body></article>';
 const wrap=xml=>'<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/"><GetRecord><record><header><identifier>oai:pubmedcentral.nih.gov:10865713</identifier></header><metadata>'+xml+'</metadata></record></GetRecord></OAI-PMH>';
 for(const [xml,expected] of [[base,null],[base.replace('specific-use="textmining"','specific-use="restricted"'),'jats_unsupported_license'],[base.replace('content-type="ccbylicense"','content-type="unknown"'),'jats_unsupported_license'],[base.replace('applies to the data','applies to the article'),'jats_unsupported_license'],[base.replace('<ext-link xlink:href="https://creativecommons.org/licenses/by/4.0/">Article license</ext-link>','Article license'),'jats_unsupported_license'],[base.replace('specific-use="textmining"','specific-use="textmining" end_date="2024-02-01"'),'jats_unsupported_license'],[base.replace('Article license</ext-link>','Article license</ext-link><ext-link xlink:href="https://creativecommons.org/licenses/by-nc/4.0/">Restriction</ext-link>'),'jats_unsupported_license']]){
  const directory=await mkdtemp(join(tmpdir(),"aha-pmc-annotation-"));t.after(()=>rm(directory,{recursive:true,force:true}));
  let calls=0;
  const opts={directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,provider:"ncbi-pmc-oai",fetcher:async url=>{calls++;return response(url,wrap(xml),"text/xml");}};
  const a=await runPublicFulltextPilot(opts);assert.equal(a.publicationAllowed,false);assert.equal(a.sourceRequests,1);
  if(expected){assert.equal(a.status,"fulltext_held");assert.equal(a.failureCode,expected);}
  else {assert.equal(a.status,"fulltext_ready_for_factual_review");assert.equal(a.receipt.license,"CC-BY-4.0");assert.equal(a.blockCount,1);}
  const b=await runPublicFulltextPilot(opts);assert.equal(b.sourceRequests,0);assert.equal(calls,1);
 }
});

test("private SQLite archive export verifies exact replay and refuses mismatched evidence",async t=>{
 const {exportPublicFulltextArchive}=await import("../scripts/export-aha-public-fulltext-archive.mjs");
 const directory=await mkdtemp(join(tmpdir(),"aha-export-source-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 const privateParent=await mkdtemp(join(tmpdir(),"aha-export-dest-"));t.after(()=>rm(privateParent,{recursive:true,force:true}));
 let calls=0;
 const fetcher=async url=>{calls++;return response(url,'<article xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">10865713</article-id><permissions><license xlink:href="https://creativecommons.org/licenses/by/4.0/"/></permissions></article-meta></front><body><p>Synthetic paragraph used only for regression testing.</p></body></article>',"application/xml");};
 const report=await runPublicFulltextPilot({directory,fetcher,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true});
 assert.equal(report.status,"fulltext_ready_for_factual_review");
 const opts={sourceDirectory:directory,privateParent,expectedReport:report,operatorApproved:true};
 const exported=await exportPublicFulltextArchive(opts);assert.equal(exported.status,"private_archive_exported");assert.equal(exported.sourceRequests,0);assert.equal(exported.sha256,report.receipt.sha256);assert.equal(calls,1);
 await assert.rejects(exportPublicFulltextArchive({...opts,operatorApproved:false}),/explicit_archive_export_required/);
 await assert.rejects(exportPublicFulltextArchive({...opts,expectedReport:{...report,receipt:{...report.receipt,sha256:"0".repeat(64)}}}),/archive_export_verification_failed/);
});

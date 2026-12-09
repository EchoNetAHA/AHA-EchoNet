// Read-only adapter for Paradisavisa's canonical article and notice-image queues.
const ID=/^[a-z0-9-]{1,96}$/;
const SHA=/^[a-f0-9]{40}$/;
const ARTICLE=/^utkast\/\d{4}-\d{2}-\d{2}\/[a-z0-9-]+\.html$/;
const IMAGE=/^utkast\/\d{4}-\d{2}-\d{2}\/bilder\/[a-z0-9-]+\.(svg|jpg|jpeg|png|webp)$/;
const NOTICE=/^bilder\/notiser\/[a-z0-9-]+\.webp$/;
function check(ok,msg){if(!ok)throw new Error(msg);}
export function importParadisavisaInventory(articles,notices,{revision,externalHolds=[]}={}){
  check(SHA.test(revision??''),'Exact source revision required');
  check(articles?.arbeidsflyt==='fortlopende'&&Array.isArray(articles.artikler),'Invalid article register');
  check(notices?.schemaVersion===1&&SHA.test(notices.sourceCommit??'')&&Array.isArray(notices.queue),'Invalid notice queue');
  check(Number.isSafeInteger(notices.sourceNotices)&&Number.isSafeInteger(notices.alreadyIntegrated)&&notices.alreadyIntegrated>=0&&notices.sourceNotices===notices.alreadyIntegrated+notices.queue.length,'Notice totals mismatch');
  const rows=[],seen=new Set();
  function add(row){
    check(!seen.has(row.id),'Duplicate canonical ID: '+row.id);
    seen.add(row.id);rows.push(row);
  }
  for(const a of articles.artikler){
    check(ID.test(a.id??'')&&typeof a.tittel==='string'&&a.tittel.trim()&&ARTICLE.test(a.artikkel??'')&&['utkast','arkivert','godkjent','publisert'].includes(a.status),'Invalid article');
    check(a.bilde==null||a.bilde===''||IMAGE.test(a.bilde),'Invalid article image path');
    if(a.bilde)check(a.bilde.split('/').slice(0,2).join('/')===a.artikkel.split('/').slice(0,2).join('/'),'Article/image date mismatch');
    add({project:'paradisavisa',id:a.id,name:a.tittel,kind:'article',source:a.artikkel,imagePath:a.bilde||null,status:a.status,
      action:a.status==='arkivert'?'preserve-archive':a.bilde?'verify-existing':'review-new'});
  }
  for(const n of notices.queue){
    check(ID.test(n.id??'')&&typeof n.title==='string'&&n.title.trim()&&NOTICE.test(n.imagePath??'')&&['pending','github-ready'].includes(n.status)&&(['notiser.json','sport-notiser.json'].includes(n.file)||/^arkiv\/notiser-\d{4}-\d{2}\.json$/.test(n.file??'')),'Invalid notice row');
    check(n.imagePath==='bilder/notiser/'+n.id+'.webp','Notice image identity mismatch');
    if(n.status==='github-ready')check(Number.isSafeInteger(n.localImage?.bytes)&&n.localImage.bytes>0&&/^[a-f0-9]{64}$/.test(n.localImage.sha256??'')&&SHA.test(n.localImage.gitSha1??''),'Missing ready-image evidence');
    add({project:'paradisavisa',id:n.id,name:n.title,kind:'notice',source:n.file,imagePath:n.imagePath,status:n.status,action:n.status==='github-ready'?'recover-or-verify':'review-new'});
  }
  check(Array.isArray(externalHolds),'Explicit external holds required');
  const holds=new Set(externalHolds);
  for(const id of holds)check(seen.has(id),'Unknown external hold');
  for(const row of rows)if(holds.has(row.id)&&row.action==='review-new')row.action='recover-or-verify';
  return {project:'paradisavisa',revision,noticeSourceRevision:notices.sourceCommit,rows,
    counts:{articles:articles.artikler.length,articleImageReferences:articles.artikler.filter(x=>x.bilde).length,noticeQueue:notices.queue.length,noticeReady:notices.queue.filter(x=>x.status==='github-ready').length,noticePending:notices.queue.filter(x=>x.status==='pending').length,previouslyIntegratedNotices:notices.alreadyIntegrated},
    existing:rows.filter(x=>x.action!=='review-new').map(({project,id})=>({project,id})),
    reviewQueue:rows.filter(x=>x.action==='review-new').map(({project,id,name,kind,source})=>({project,id,name,kind,source})),
    candidates:[],productionEnabled:false,
    reason:'Read full article or notice, verify actual image files and concurrent work, bind evidence-based brief and visual variation before ordering'};
}
// This validates recorded evidence fields, not the truth of a human review.
export function validateEditorialBrief(brief,{articleHash}={}){
  check(/^[a-f0-9]{64}$/.test(articleHash??'')&&brief?.articleSha256===articleHash,'Brief must match exact source content');
  check(brief.fullTextRead===true&&Array.isArray(brief.motifs)&&brief.motifs.length>0,'Full text and grounded motifs required');
  for(const m of brief.motifs)check(typeof m.motif==='string'&&m.motif.trim()&&typeof m.articleAnchor==='string'&&m.articleAnchor.trim(),'Each motif needs a source anchor');
  check(Array.isArray(brief.previousImageReviews)&&brief.previousImageReviews.length===3&&new Set(brief.previousImageReviews.map(x=>x.imageSha256)).size===3,'Three distinct prior images required');
  for(const r of brief.previousImageReviews)check(/^[a-f0-9]{64}$/.test(r.imageSha256??'')&&['medium','composition','perspective','palette'].every(k=>typeof r[k]==='string'&&r[k].trim()),'Missing visual review evidence');
  check(['medium','composition','perspective','palette','prompt'].every(k=>typeof brief[k]==='string'&&brief[k].trim()),'Incomplete visual brief');
  check(brief.preserveExisting===true,'Existing illustrations must be preserved');
  return true;
}

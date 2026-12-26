// Manual staging test overlay ONLY. Never invoked by default preview or production.
import {readFile,writeFile,stat,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const APPROVED_STAGE='https://sstuzwppsheivczyqrim.supabase.co';
const SDK_SHA384='8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p';
const OLD='<script type="module" src="js/ahaNotebookSyntheticWorkbench.mjs"></script>';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX=/^[0-9a-f]{64}$/;
const pair=(v,re)=>{const a=String(v||'').split(',').map(x=>x.trim().toLowerCase());return a.length===2&&a.every(x=>re.test(x))&&new Set(a).size===2?a:null};
export async function prepareNotebookStagePreview({dist,env=process.env,sdkPath}={}){
 const ids=pair(env.AHA_NOTEBOOK_STAGING_OWNER_IDS,UUID),hashes=pair(env.AHA_NOTEBOOK_STAGING_EMAIL_HASHES,HEX);
 const key=String(env.AHA_NOTEBOOK_STAGING_PUBLISHABLE_KEY||'');
 if(env.AHA_NOTEBOOK_STAGE_TEST_ENABLED!=='1'||env.AHA_NOTEBOOK_STAGING_PROJECT_URL!==APPROVED_STAGE||!/^sb_publishable_[A-Za-z0-9_-]{24,200}$/.test(key)||!ids||!hashes)throw Error('Invalid explicit notebook staging deployment configuration');
 if(!dist||!sdkPath)throw Error('Dist and pinned SDK file required');
 const at=n=>path.join(dist,n);
 const [html,db,sdk]=await Promise.all([readFile(at('notes-workbench.html'),'utf8'),readFile(at('js/ahaDb.js'),'utf8'),readFile(sdkPath)]);
 if(html.split(OLD).length!==2||!db.includes('AHA_CLOUDFLARE_PREVIEW_DATA_API_READ_ONLY')||!db.includes('AHA_PREVIEW_READ_ONLY'))throw Error('Unexpected preview source or missing global read-only guard');
 if(createHash('sha384').update(sdk).digest('base64')!==SDK_SHA384)throw Error('Pinned Supabase SDK content mismatch');
 for(const n of ['js/ahaNotebookStagingEntry.mjs','js/ahaNotebookStagingLogin.mjs'])if(!(await stat(at(n))).isFile())throw Error('Missing notebook stage module');
 const additions=[['js/ahaNotebookStageDeploymentConfig.js','window.AHA_NOTEBOOK_STAGE_TEST_SETTINGS=Object.freeze('+JSON.stringify({enabled:true,url:APPROVED_STAGE,publishableKey:key,ownerIds:ids,emailHashes:hashes})+');\n'],['js/ahaNotebookStageSupabaseSdk.js',sdk]];
 for(const [n] of additions){try{await stat(at(n));throw Error('Staging artifact already exists')}catch(e){if(e.code!=='ENOENT')throw e}}
 const newHtml=html.replace(OLD,'<script src="js/ahaNotebookStageDeploymentConfig.js"></script>\n<script src="js/ahaNotebookStageSupabaseSdk.js"></script>\n<script type="module" src="js/ahaNotebookStagingLogin.mjs"></script>');
 const created=[];
 try{for(const [n,bytes] of additions){await writeFile(at(n),bytes,{flag:'wx'});created.push(n)}await writeFile(at('notes-workbench.html'),newHtml)}
 catch(e){for(const n of created)await unlink(at(n)).catch(()=>{});throw e}
 return {page:'notes-workbench.html',added:additions.map(x=>x[0])};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 await prepareNotebookStagePreview({dist:process.argv[2],sdkPath:process.argv[3]});
 console.log('Isolated notebook stage preview overlay prepared. Other preview pages remain unchanged.');
}

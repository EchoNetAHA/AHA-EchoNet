// Explicit, prebuilt local image only. No image pull or external text service.
import {spawnSync} from "node:child_process";
import {randomUUID} from "node:crypto";
const imageOk=x=>typeof x==="string"&&/^sha256:[0-9a-f]{64}$/.test(x);
const textOk=(x,n)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=n&&!/[\u0000-\u001f\u007f]/.test(x);
export function buildArgosInvocation({imageId,containerName}={}){
 if(!imageOk(imageId)||typeof containerName!=="string"||!/^aha-argos-[a-f0-9-]{36}$/.test(containerName))throw Error("pinned_local_image_required");
 return ["run","--rm","--name",containerName,"--pull","never","--network","none","--read-only","--tmpfs","/tmp:rw,noexec,nosuid,size=128m","--cap-drop","ALL","--security-opt","no-new-privileges","--memory","3g","--cpus","2","--pids-limit","128","-i",imageId];
}
export function createArgosTranslationAdapter({imageId,operatorApproved=false}={}){
 if(operatorApproved!==true||!imageOk(imageId))throw Error("explicit_local_image_approval_required");
 return async input=>{
  if(input?.language!=="nb-NO"||!textOk(input.originalText,4000)||!Array.isArray(input.originalSection)||input.originalSection.length>8||!input.originalSection.every(x=>textOk(x,240)))throw Error("invalid_translation_input");
  const name="aha-argos-"+randomUUID(),args=buildArgosInvocation({imageId,containerName:name});
  try{
   const out=spawnSync("docker",args,{input:JSON.stringify({originalText:input.originalText,originalSection:input.originalSection}),encoding:"utf8",timeout:90000,maxBuffer:65536,shell:false});
   if(out.error||out.status!==0)throw Error("local_translation_unavailable");
   const result=JSON.parse(out.stdout);
   if(result.model!=="argos-en-nb-1.9"||!textOk(result.norwegianText,6000)||!Array.isArray(result.norwegianSection)||result.norwegianSection.length!==input.originalSection.length||!result.norwegianSection.every(x=>textOk(x,240)))throw Error("invalid_local_translation_output");
   return {norwegianText:result.norwegianText,norwegianSection:result.norwegianSection};
  }finally{
   // The client may time out before the container exits.
   spawnSync("docker",["rm","-f",name],{stdio:"ignore",timeout:5000,shell:false});
  }
 };
}

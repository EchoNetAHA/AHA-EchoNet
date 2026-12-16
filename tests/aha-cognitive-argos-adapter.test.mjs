import test from "node:test";
import assert from "node:assert/strict";
import {buildArgosInvocation,createArgosTranslationAdapter} from "../server/ahaResearchArgosAdapter.js";
const imageId="sha256:"+"a".repeat(64),containerName="aha-argos-12345678-1234-1234-1234-123456789abc";
test("local translation invocation disallows pulling images and external networking",()=>{
 const args=buildArgosInvocation({imageId,containerName});
 for(const pair of [["--pull","never"],["--network","none"],["--cap-drop","ALL"]])assert.equal(args[args.indexOf(pair[0])+1],pair[1]);
 assert.ok(args.includes("--read-only"));assert.equal(args.at(-1),imageId);assert.ok(!args.includes("--volume"));
 assert.throws(()=>buildArgosInvocation({imageId:"argos:latest",containerName}),/pinned_local_image_required/);
 assert.throws(()=>createArgosTranslationAdapter({imageId}),/explicit_local_image_approval_required/);
});
test("invalid source input is rejected before launching container",async()=>{
 const translate=createArgosTranslationAdapter({imageId,operatorApproved:true});
 await assert.rejects(translate({language:"en",originalText:"Test",originalSection:[]}),/invalid_translation_input/);
 await assert.rejects(translate({language:"nb-NO",originalText:"x".repeat(4001),originalSection:[]}),/invalid_translation_input/);
});

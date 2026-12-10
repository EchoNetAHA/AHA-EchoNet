import {readFileSync,writeFileSync} from "node:fs";
import {makeDialecticalQualityWorksheet,scoreDialecticalQualityWorksheet} from "../server/ahaDialecticalQualityReviewV1.js";
const [action,reportPath,third,fourth,...rest]=process.argv.slice(2);
try{
 if(rest.length||!reportPath||!third||!["worksheet","score"].includes(action)||
    (action==="worksheet"&&fourth)||(action==="score"&&!fourth))throw Error("Invalid arguments");
 const report=JSON.parse(readFileSync(reportPath,"utf8"));
 const result=action==="worksheet"?makeDialecticalQualityWorksheet(report):
   scoreDialecticalQualityWorksheet(report,JSON.parse(readFileSync(third,"utf8")));
 writeFileSync(action==="worksheet"?third:fourth,JSON.stringify(result,null,2)+"\n",{flag:"wx",mode:0o600});
 console.log(JSON.stringify({format:result.format,case_count:result.cases?.length??result.case_count}));
}catch{console.error("Usage: review-dialectical-quality.mjs worksheet REPORT NEW_WORKSHEET | score REPORT REVIEW NEW_ASSESSMENT. Invalid or unavailable input.");process.exitCode=1;}

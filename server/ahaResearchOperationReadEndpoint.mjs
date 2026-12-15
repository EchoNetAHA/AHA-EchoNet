import {createPrivateResearchReadHandler} from "./ahaResearchMapReadEndpoint.mjs";
import {parseResearchOperation} from "../experiments/insight-reasoning/research-operation-contract.mjs";
export function createResearchOperationReadHandler(options){return createPrivateResearchReadHandler({...options,parseExport:parseResearchOperation,kind:"research_operation"});}

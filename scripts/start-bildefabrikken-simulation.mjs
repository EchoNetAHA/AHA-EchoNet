// Explicit local staging entrypoint. Never bind the public AHA server.
import { createBildefabrikkenSimulation } from '../server/ahaBildefabrikkenSimulation.mjs';
const directory=process.env.BF_SIM_QUEUE_DIR;
const operatorToken=process.env.BF_SIM_OPERATOR_TOKEN;
const port=Number(process.env.BF_SIM_PORT||3031);
if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Invalid staging port');
const service=await createBildefabrikkenSimulation({directory,operatorToken,stepMs:1000,servePanel:true});
try{await new Promise((ok,fail)=>{service.server.once('error',fail);service.server.listen(port,'127.0.0.1',ok);});}
catch(e){await service.close();throw e;}
console.log('Bildefabrikken private simulation: http://127.0.0.1:'+port+'/bildefabrikken.html');
let closing=false;
async function stop(){if(closing)return;closing=true;await service.close();}
process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());

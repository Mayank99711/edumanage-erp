import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync, existsSync} from 'node:fs';
import {TEMPLATE_VERSION} from './hierarchy/catalog.js';
import {templateManifest} from './hierarchy/plan.js';
import {runSeeder,guardDatabase,verifyConnection,planSummary} from './hierarchy/runner.js';
function args(argv){const out={mode:'plan',scope:'all',confirmDb:null,repeat:false,report:null};let modeSeen=false;for(const a of argv){if(['--plan','--apply','--verify'].includes(a)){if(modeSeen)throw Error('Choose one mode');modeSeen=true;out.mode=a.slice(2);}else if(a.startsWith('--scope=')){out.scope=a.slice(8);}else if(a.startsWith('--confirm-db=')){out.confirmDb=a.slice(13);}else if(a==='--repeat-check'){out.repeat=true;}else if(a.startsWith('--report=')){out.report=a.slice(9);}else throw Error(`Unknown argument: ${a}`);}if(!['master','all'].includes(out.scope)||out.repeat&&out.mode!=='apply')throw Error('Invalid scope or repeat option');return out;}
const output=(x,path)=>{const json=JSON.stringify(x,null,2);console.log(json);if(path)writeFileSync(resolve(path),json+'\n',{flag:'wx'});};
async function main(){const options=args(process.argv.slice(2));
 if(options.report&&existsSync(resolve(options.report)))throw Error('Report already exists. Choose a new report filename.');
 if(options.mode==='plan'){const summary={mode:'plan',scope:options.scope,...planSummary()};output(summary);if(options.report)writeFileSync(resolve(options.report),JSON.stringify({...summary,templates:templateManifest()},null,2)+'\n',{flag:'wx'});return;}
 // Resolve .env relative to this script, not to whichever directory launched node.
 const {config}=await import('dotenv');config({path:fileURLToPath(new URL('../.env',import.meta.url)),override:false});
 const target=guardDatabase(process.env,options.confirmDb);const {PrismaClient}=await import('@prisma/client');const db=new PrismaClient();
 try{await verifyConnection(db,target);const result=await runSeeder(db,{scope:options.scope,verify:options.mode==='verify'});let repeat=null;let verification=null;
  if(options.mode==='apply'){if(options.repeat){repeat=await runSeeder(db,{scope:options.scope});if(repeat.stats.created!==0)throw Error('Idempotency check failed: second pass inserted rows.');}verification=await runSeeder(db,{scope:options.scope,verify:true});}
  output({mode:options.mode,templateVersion:TEMPLATE_VERSION,database:target,result,repeat,verification},options.report);
 }finally{await db.$disconnect();}
}
main().catch(error=>{console.error(`Academic hierarchy seeder stopped: ${String(error.message).replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[database URL redacted]')}`);process.exitCode=1;});

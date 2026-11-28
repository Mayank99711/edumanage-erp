import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync,existsSync} from 'node:fs';
import {guardDatabase,verifyConnection} from './hierarchy/runner.js';
import {runFunctional,functionalSummary} from './hierarchy/functional.js';
const args=process.argv.slice(2);
async function main(){
 const modes=args.filter(a=>['--plan','--apply','--verify'].includes(a));
 if(modes.length!==1||args.some(a=>!['--plan','--apply','--verify','--publish-test-institutions','--repeat-check'].includes(a)&&!a.startsWith('--confirm-db=')&&!a.startsWith('--report=')))throw Error('Choose --plan, --apply or --verify; use --confirm-db=education_erp; optional --publish-test-institutions --repeat-check --report=FILE.');
 const mode=modes[0],publish=args.includes('--publish-test-institutions'),repeat=args.includes('--repeat-check'),path=args.find(a=>a.startsWith('--report='))?.slice(9);
 if(repeat&&mode!=='--apply')throw Error('--repeat-check requires --apply');
 if(path&&existsSync(resolve(path)))throw Error('Report already exists; use a fresh filename.');
 if(mode==='--plan'){console.log(JSON.stringify(functionalSummary(),null,2));return;}
 const {config}=await import('dotenv');config({path:fileURLToPath(new URL('../.env',import.meta.url)),override:false});
 const target=guardDatabase(process.env,args.find(a=>a.startsWith('--confirm-db='))?.slice(13));
 const {PrismaClient}=await import('@prisma/client');const db=new PrismaClient();
 try{await verifyConnection(db,target);const options={publish,password:process.env.ERP_FIXTURE_PASSWORD};const result=await runFunctional(db,{...options,verify:mode==='--verify'});let again=null,verification=null;
 if(mode==='--apply'){if(repeat){again=await runFunctional(db,options);if(again.stats.created||again.results.some(r=>r.visibility.changed))throw Error('Repeat run created records or changed publication');}verification=await runFunctional(db,{...options,verify:true});}
 const out={database:target,mode,result,repeat:again&&{stats:again.stats},verification:verification&&{stats:verification.stats}};const json=JSON.stringify(out,null,2);console.log(json);if(path)writeFileSync(resolve(path),json+'\n',{flag:'wx'});
 }finally{await db.$disconnect();}
}
main().catch(e=>{console.error('Functional seeder stopped: '+String(e.message).replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[database URL redacted]'));process.exitCode=1;});

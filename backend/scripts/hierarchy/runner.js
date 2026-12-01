import {TEMPLATES, normalized, validateTemplates} from './catalog.js';
import {buildFixture, stableId, validateFixture, planSummary} from './plan.js';
import {academicKind} from '../../src/modules/operations/policy.js';
import {hashPassword, generateToken} from '../../src/modules/access/crypto.js';
const txOptions={isolationLevel:'Serializable',maxWait:10000,timeout:120000};
const readyTypes=new Set(['pre-school','school','coaching-centre','college','university']);
const counters=()=>({created:0,reused:0,verified:0});
const matches=(row,identity)=>Object.entries(identity).every(([k,v])=>row[k]===v);
function fail(msg){throw new Error(msg);}
export function resolveType(rows,template){
 const keys=new Set([template.slug,template.name,...template.aliases].map(normalized));
 const matched=rows.filter(r=>keys.has(normalized(r.slug))||keys.has(normalized(r.name)));
 if(matched.length>1)fail(`Ambiguous existing master type for ${template.slug}; resolve duplicates manually before seeding.`);
 return matched[0]??null;
}
// Existing records are reused without UPDATE, even if users have edited display fields.
// Reserved seed identity collisions and unexpected relationships fail closed.
export async function ensureRow(tx,row,stats,{verify=false,makePassword=async()=>hashPassword(generateToken())}={}){
 const d=row.data;
 const conditions=[{id:d.id},row.natural];
 if(row.model==='institute')conditions.push({name:{equals:d.name,mode:'insensitive'}});
 const found=await tx[row.model].findMany({where:{OR:conditions},take:3});
 if(found.length>1)fail(`Duplicate or conflicting identity: ${row.key}`);
 if(found.length===1){const existing=found[0];if(!verify&&row.model==='institute'&&existing.published)fail(`Published fixture is not writable: ${row.key}`);if(existing.id!==d.id||!matches(existing,row.identity))fail(`Reserved fixture identity or parent conflict: ${row.key}; no existing record will be changed.`);stats[verify?'verified':'reused']++;return existing;}
 if(verify)fail(`Missing seeded record: ${row.key}`);
 const data=row.model==='user'?{...d,passwordHash:await makePassword()}:d;
 const inserted=await tx[row.model].create({data});stats.created++;return inserted;
}
export async function runMaster(db,{verify=false}={}){
 validateTemplates();
 return db.$transaction(async tx=>{
  const types=await tx.instituteType.findMany();const results=[], stats=counters();
  const ids=new Set();
  for(const t of TEMPLATES){let type=resolveType(types,t);
   if(!type){if(verify)fail(`Missing institution type: ${t.slug}`);type=await tx.instituteType.create({data:{id:stableId(`type:${t.slug}`),slug:t.slug,name:t.name,active:readyTypes.has(t.slug)}});types.push(type);stats.created++;}
   else stats[verify?'verified':'reused']++;
   if(ids.has(type.id))fail(`Master type reused for different template: ${t.slug}`);ids.add(type.id);
   const slug=`hse-${t.slug}`;
   // Public discovery taxonomy is separate from the source hierarchy template.
   const cats=await tx.discoveryCategory.findMany({where:{OR:[{slug},{typeId:type.id,parentId:null,name:{equals:t.category,mode:'insensitive'}}]},take:3});
   if(cats.length>1)fail(`Duplicate discovery category: ${t.slug}`);
   let category=cats[0];
   if(category){if(category.typeId!==type.id||category.parentId!==null||normalized(category.name)!==normalized(t.category))fail(`Discovery category collision: ${slug}`);stats[verify?'verified':'reused']++;}
   else {if(verify)fail(`Missing discovery category: ${t.slug}`);category=await tx.discoveryCategory.create({data:{id:stableId(`discovery:${t.slug}`),slug,name:t.category,description:`Discovery classification for ${t.name.toLowerCase()}.`,typeId:type.id,parentId:null,displayOrder:100+results.length,active:type.active&&readyTypes.has(t.slug)}});stats.created++;}
   results.push({template:t.slug,id:type.id,slug:type.slug,active:type.active,categoryId:category.id});
  }
  return {stats,types:results};
 },txOptions);
}
export async function runFixture(db,template,type,{verify=false,makePassword}={}){
 if(template.mode!=='LEGACY'&&academicKind(type.slug)!==template.mode)fail(`Existing type ${template.slug} has an unsupported slug for its academic mode. Review the alias in institution configuration before creating fixtures.`);
 const fixture=buildFixture(template,type.id,type.categoryId);validateFixture(fixture);
 // Direct seed creation bypasses application workflows, so only synthetic, unpublished tenants are permitted.
 // Never attach fixture data to an existing tenant selected by name or arbitrary tenant ID.
 return db.$transaction(async tx=>{
  const stats=counters();
  // Once a synthetic institute is published, hierarchy rows are verification-only.
  // An incomplete or modified published hierarchy fails rather than inserting new records.
  const root=(await tx.institute.findMany({where:{id:fixture.instituteId},take:1}))[0];
  const readOnly=verify||root?.published===true;
  for(const row of fixture.rows)await ensureRow(tx,row,stats,{verify:readOnly,makePassword});
  return {type:template.slug,instituteId:fixture.instituteId,stats,nativeRows:fixture.rows.length};
 },txOptions);
}
export async function runSeeder(db,{scope='all',verify=false,makePassword}={}){
 if(!['master','all'].includes(scope))fail('Invalid scope (master or all)');
 const master=await runMaster(db,{verify});const fixtures=[];
 if(scope==='all')for(const t of TEMPLATES){const type=master.types.find(x=>x.template===t.slug);try{fixtures.push(await runFixture(db,t,type,{verify,makePassword}));}catch(error){const e=new Error(`Fixture ${t.slug} failed. Previous tenant transactions may have committed; safely rerun after resolving. ${error.message}`);e.code=error.code;throw e;}}
 const stats=counters();for(const x of [master,...fixtures])for(const k of Object.keys(stats))stats[k]+=x.stats[k];
 return {scope,stats,master,fixtures};
}
// Confirmation is deliberately exact and explicit. Plan mode never requires a DB URL.
export function guardDatabase(env,confirmedDb){
 if(!['development','test'].includes(env.NODE_ENV))fail('Seeder requires NODE_ENV=development or test; never production.');
 let url;try{url=new URL(env.DATABASE_URL);}catch{fail('DATABASE_URL must be configured in the backend environment.');}
 const name=decodeURIComponent(url.pathname.slice(1));
 const standard=/^education_erp(?:_(?:dev|test|release_test|hierarchy_test)(?:_[a-z0-9]+)*)?$/.test(name);
 const razorpay=env.NODE_ENV==='test'&&env.ERP_ALLOW_TEST_DATABASE==='YES'&&/^education_erp_rzp_verify_[a-z0-9_]+$/.test(name);
 if(!['postgres:','postgresql:'].includes(url.protocol)||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||!(standard||razorpay)||url.hash||[...url.searchParams].some(([k,v])=>k!=='schema'||v!=='public'))fail('Only an explicitly confirmed local education_erp development/test database and public schema are supported.');
 if(confirmedDb!==name)fail(`Pass --confirm-db=${name} to confirm the exact target. No credentials are printed.`);
 return name;
}
export async function verifyConnection(db,expected){const [row]=await db.$queryRaw`SELECT current_database() AS name, current_schema() AS schema`;if(row?.name!==expected||row?.schema!=='public')fail('Connected database/schema does not match the confirmed target.');}
export {planSummary};

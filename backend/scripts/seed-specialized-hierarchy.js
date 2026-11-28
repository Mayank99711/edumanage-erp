import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync,existsSync} from 'node:fs';
import {TEMPLATES,walk,validateTemplates} from './hierarchy/catalog.js';
import {stableId,code,buildFixture} from './hierarchy/plan.js';
import {ensureRow,resolveType,guardDatabase,verifyConnection} from './hierarchy/runner.js';
import {SPECIALIZED,privateKinds,validateEdge} from '../src/modules/hierarchy/policy.js';
import {hashPassword,verifyPassword} from '../src/modules/access/crypto.js';
const options={isolationLevel:'Serializable',timeout:120000,maxWait:10000};
const counts=()=>({created:0,reused:0,verified:0});
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
export const definition=t=>({slug:t.slug,levels:t.hierarchy,engine:SPECIALIZED.includes(t.slug)?'SPECIALIZED':'EXISTING'});
export function specializedPlan(t,type,categoryId,permissionIds={}){
 const base=buildFixture(t,type.id,categoryId),instituteId=base.instituteId,root=base.rows[0].data;
 const templateId=stableId(`specialized:template:${t.slug}:1`),hierarchyId=stableId(`specialized:${t.slug}:hierarchy`);
 const rows=[],nodes=[],accounts=[];
 function add(model,key,data,identity,natural=identity){const id=stableId(`specialized:${t.slug}:${model}:${key}`);rows.push({key:`${t.slug}:${model}:${key}`,model,data:{id,...data},identity,natural});return id;}
 const tenant=(model,key,data,identity,natural=identity)=>add(model,key,{instituteId,...data},{instituteId,...identity},{instituteId,...natural});
 rows.push({key:`${t.slug}:hierarchy`,model:'institutionAcademicHierarchy',data:{id:hierarchyId,instituteId,typeId:type.id,templateId},identity:{instituteId,typeId:type.id,templateId},natural:{instituteId}});
 const byPath=new Map();
 walk(t.samples,(n,path,order)=>{const key=path.map(x=>x.name).join(' / '),parentId=path.length===1?null:byPath.get(path.slice(0,-1).map(x=>x.name).join(' / '));const c=code('NODE',key);const id=tenant('academicHierarchyNode',key,{hierarchyId,parentId,kind:n.kind,code:c,name:n.name,description:`${n.kind} in the ${t.name} test catalogue.`,displayOrder:order,active:true},{hierarchyId,parentId,kind:n.kind,code:c},{hierarchyId,code:c});byPath.set(key,id);nodes.push({id,parentId,kind:n.kind,name:n.name,active:true});});
 const group=nodes.find(n=>n.kind===(t.slug==='research-institute'?'Project':t.hierarchy.at(-1))&&!privateKinds.has(n.kind))||nodes.find(n=>!privateKinds.has(n.kind));
 check(group,'No eligible academic group');
 function person(key,label,role){const email=`${key}.${t.slug}@hierarchy.example.test`,userId=add('user',key,{email,fullName:label,status:'ACTIVE',platformRole:'USER',emailVerifiedAt:new Date('2026-11-27T00:00:00Z')},{email,status:'ACTIVE',platformRole:'USER'},{email});const membershipId=tenant('tenantMembership',key,{userId,role,status:'ACTIVE'},{userId,role,status:'ACTIVE'},{userId});accounts.push({role:key,email});return {userId,membershipId,email,label};}
 person('admin','Synthetic Institute Administrator','INSTITUTE_ADMIN');
 const teacher=person('teacher','Synthetic Academic Instructor','EMPLOYEE'),staff=person('staff','Synthetic Operations Coordinator','EMPLOYEE');
 for(const [key,p,title,permissions] of [['teacher',teacher,'Academic Instructor',['dashboard.view','lms.view','lms.create','lms.update','lms.publish']],['staff',staff,'Operations Coordinator',['dashboard.view','leave.view','leave.create']]]){
  const roleCode=`HSE-SPECIAL-${key.toUpperCase()}`;const roleId=tenant('instituteRole',key,{name:title+' (Test)',code:roleCode,active:true},{code:roleCode,active:true},{code:roleCode});
  for(const pc of permissions){const permissionId=permissionIds[pc];check(permissionId,`Missing permission ${pc}`);add('rolePermission',`${key}:${pc}`,{roleId,permissionId},{roleId,permissionId});}
  tenant('membershipRole',key,{membershipId:p.membershipId,roleId},{membershipId:p.membershipId,roleId});
  tenant('employee',key,{membershipId:p.membershipId,employeeCode:roleCode,department:key==='teacher'?'Academic instruction':'Administration',designation:title,joiningDate:new Date('2026-04-01'),active:true},{membershipId:p.membershipId,employeeCode:roleCode,active:true},{employeeCode:roleCode});
 }
 const assign=(key,nodeId,membershipId,role)=>tenant('hierarchyMembership',key,{nodeId,membershipId,role,active:true},{nodeId,membershipId,role,active:true},{nodeId,membershipId});
 const admission=(key,p,nodeId)=>tenant('hierarchyApplication',key,{nodeId,applicantName:p.label,email:p.email,phone:'0000000000',status:'APPROVED',membershipId:p.membershipId},{nodeId,email:p.email,membershipId:p.membershipId},{nodeId,email:p.email});
 if(t.slug==='research-institute'){
  const projects=nodes.filter(n=>n.kind==='Project');projects.forEach(p=>assign(`teacher:${p.id}`,p.id,teacher.membershipId,'INSTRUCTOR'));
  nodes.filter(n=>n.kind==='Research Scholar').forEach((n,i)=>{const p=person(`student${i+1}`,n.name+' (Test Scholar)','STUDENT');assign(`scholar:${i}`,n.parentId,p.membershipId,'LEARNER');assign(`scholar-position:${i}`,n.id,p.membershipId,'LEARNER');admission(`scholar:${i}`,p,n.parentId);});
 }else{
  assign('teacher',group.id,teacher.membershipId,'INSTRUCTOR');
  for(let i=1;i<=2;i++){const p=person(`student${i}`,i===1?'Aditi Test Learner':'Rohan Test Learner','STUDENT');assign(`learner:${i}`,group.id,p.membershipId,'LEARNER');admission(`learner:${i}`,p,group.id);}
 }
 tenant('hierarchyApplication','pending',{nodeId:group.id,applicantName:'Synthetic Pending Applicant',email:`applicant.${t.slug}@hierarchy.example.test`,phone:'0000000000',status:'PENDING'},{nodeId:group.id,email:`applicant.${t.slug}@hierarchy.example.test`},{nodeId:group.id,email:`applicant.${t.slug}@hierarchy.example.test`});
 const activityKind=({ 'technical-vocational-institute':'PRACTICAL','computer-it-institute':'PRACTICAL','research-institute':'RESEARCH','distance-online-learning-centre':'ONLINE','sports-academy':'PRACTICAL'})[t.slug]||'LESSON';
 for(const [key,kind,title,content] of [['orientation',activityKind,`${group.name}: guided orientation (Test)`,`Review ${group.name}, discuss learning objectives and agree on the next supervised activity.`],['resource','RESOURCE',`${group.name}: study guide (Test)`,`Record the key concepts, practical observations and questions for the next session.`],['assignment','ASSIGNMENT',`${group.name}: reflection exercise (Test)`,`Prepare a short reflection on the learning activity and discuss it with the assigned instructor.`]])tenant('hierarchyActivity',key,{nodeId:group.id,kind,title,content,startsAt:key==='orientation'?new Date('2026-11-30T04:30:00Z'):null,published:true},{nodeId:group.id,kind,title},{nodeId:group.id,kind,title});
 for(const [i,[page,title,content]] of [['About','Overview',`Synthetic ${t.name} for local ERP functional testing.`],['Faculty','Academic team','Test instructors and staff are available in the authorized workspace.'],['Facilities','Learning environment',`The test catalogue covers ${t.hierarchy.join(', ')}. No real campus facilities are represented.`],['Contact','Admissions enquiries','Synthetic testing institution. Use the local test administrator workspace; no real contact details are published.']].entries())tenant('publicSection',page,{title:`${page}: ${title}`,content,published:true,displayOrder:20+i},{title:`${page}: ${title}`},{title:`${page}: ${title}`});
 return {instituteId,root,hierarchyId,nodes,rows,accounts,group:group.name};
}
export async function runSpecialized(db,{password,publish=false,verify=false,initializePublishedFixtures=false,passwordHasher=hashPassword,passwordVerifier=verifyPassword}={}){
 validateTemplates();if(!verify)check(typeof password==='string'&&password.length>=16&&password.length<=128,'Set the test-only password (16–128 characters).');
 // Do not modify previous fixtures. All existing hierarchy master/native records must already be present.
 const types=await db.instituteType.findMany(),permissions=await db.permission.findMany(),permissionIds=Object.fromEntries(permissions.map(p=>[p.code,p.id]));
 const masters=[];for(const t of TEMPLATES){const type=resolveType(types,t);check(type,`Missing master ${t.slug}; run the previous hierarchy seeder first.`);const cat=await db.discoveryCategory.findFirst({where:{typeId:type.id,parentId:null,name:{equals:t.category,mode:'insensitive'}}});check(cat,`Missing discovery category ${t.slug}`);masters.push({t,type,cat});}
 const masterStats=counts();await db.$transaction(async tx=>{for(const {t,type} of masters){const id=stableId(`specialized:template:${t.slug}:1`),d=definition(t);const row=await ensureRow(tx,{key:t.slug,model:'academicHierarchyTemplate',data:{id,typeId:type.id,version:1,definition:d},identity:{typeId:type.id,version:1},natural:{typeId:type.id,version:1}},masterStats,{verify});check(JSON.stringify(row.definition)===JSON.stringify(d)||row.definition.slug===d.slug&&row.definition.engine===d.engine&&JSON.stringify(row.definition.levels)===JSON.stringify(d.levels),`Template ${t.slug} differs; create a reviewed new version.`);}},options);
 const result=[];
 for(const {t,type,cat} of masters.filter(x=>SPECIALIZED.includes(x.t.slug))){const plan=specializedPlan(t,type,cat.id,permissionIds);try{result.push(await db.$transaction(async tx=>{
  const root=await tx.institute.findUnique({where:{id:plan.instituteId}});check(root&&['slug','name','typeId','categoryId','academicMode','description'].every(k=>root[k]===plan.root[k]),'Reserved fixture identity changed; no writes.');
  const stat=counts();
  // An earlier fixture can have been published by an administrator before the
  // specialized engine existed. Only allow explicit first-time initialization
  // for the exact reserved synthetic institute, never repair an existing live tree.
  const existingHierarchy=await tx.institutionAcademicHierarchy.findUnique({where:{instituteId:root.id}});
  const needsPublishedInitialization=root.published&&!existingHierarchy;
  const initializePublished=!verify&&needsPublishedInitialization&&initializePublishedFixtures&&publish;
  if(!verify&&needsPublishedInitialization&&!initializePublished)throw Error('Missing seeded record: '+t.slug+':hierarchy. Already published reserved fixture has no specialized hierarchy. Use --apply --publish-test-institutions --initialize-published-fixtures to initialize it explicitly.');
  const readOnly=verify||(root.published&&!initializePublished);
  for(const r of plan.rows){const row=await ensureRow(tx,r,stat,{verify:readOnly,makePassword:()=>passwordHasher(password)});if(r.model==='user'&&!verify)check(await passwordVerifier(password,row.passwordHash),`Existing test account ${r.data.email} uses a different password; no reset performed.`);}
  const nodes=await tx.academicHierarchyNode.findMany({where:{instituteId:root.id,hierarchyId:plan.hierarchyId}}),byId=new Map(nodes.map(n=>[n.id,n]));for(const n of nodes){check(!n.parentId||byId.has(n.parentId),'Orphan hierarchy node');validateEdge(t.hierarchy,n.kind,n.parentId?{...byId.get(n.parentId),active:true}:null);}
  if(initializePublished)await tx.auditLog.create({data:{instituteId:root.id,action:'SPECIALIZED_TEST_HIERARCHY_INITIALIZED',entityType:'Institute',entityId:root.id,metadata:{synthetic:true,previouslyPublished:true}}});
  let changed=0;let visible=root.approved&&root.published&&type.active&&cat.active;
  if(publish){const mt=await tx.instituteType.findUnique({where:{id:type.id}}),mc=await tx.discoveryCategory.findUnique({where:{id:cat.id}});check(mt&&mc&&mc.typeId===mt.id&&!mc.parentId,'Invalid discovery category');const canType=mt.id===stableId(`type:${t.slug}`)&&mt.slug===t.slug&&mt.name===t.name;const canCat=mc.id===stableId(`discovery:${t.slug}`)&&mc.slug===`hse-${t.slug}`&&mc.name===t.category;
   if((mt.active||canType)&&(mc.active||canCat)){
    if(verify)check(mt.active&&mc.active&&root.approved&&root.published,'Publication verification failed');
    else{if(!mt.active){await tx.instituteType.update({where:{id:mt.id},data:{active:true}});changed++;}if(!mc.active){await tx.discoveryCategory.update({where:{id:mc.id},data:{active:true}});changed++;}if(!root.approved||!root.published){await tx.institute.update({where:{id:root.id},data:{approved:true,published:true}});await tx.auditLog.create({data:{instituteId:root.id,action:'SPECIALIZED_TEST_CATALOGUE_PUBLISHED',entityType:'Institute',entityId:root.id,metadata:{synthetic:true}}});changed++;}}
    visible=true;
   }else visible=false;
  }
  return {type:t.slug,slug:root.slug,group:plan.group,nodes:plan.nodes.length,stats:stat,visible,changed,initializedPublished:initializePublished,accounts:plan.accounts};
 },options));}catch(e){throw Error(`${t.slug}: ${e.message}. Earlier tenant transactions may have committed; safely rerun.`);}}
 return {masters:masterStats,results:result};
}
export async function cli(args){const modes=args.filter(x=>['--plan','--apply','--verify','--check-db'].includes(x));check(modes.length===1&&args.every(x=>['--plan','--apply','--verify','--check-db','--publish-test-institutions','--repeat-check','--initialize-published-fixtures'].includes(x)||x.startsWith('--confirm-db=')||x.startsWith('--report=')),'Use --plan, --apply, --verify or --check-db, plus --confirm-db and optional publication/repeat/report flags.');const mode=modes[0];check(!args.includes('--initialize-published-fixtures')||(mode==='--apply'&&args.includes('--publish-test-institutions')),'--initialize-published-fixtures requires --apply and --publish-test-institutions.');if(mode==='--plan'){const perms=Object.fromEntries(['dashboard.view','lms.view','lms.create','lms.update','lms.publish','leave.view','leave.create'].map(k=>[k,stableId(k)]));console.log(JSON.stringify(TEMPLATES.filter(t=>SPECIALIZED.includes(t.slug)).map(t=>{const p=specializedPlan(t,{id:stableId(`type:${t.slug}`)},stableId(`discovery:${t.slug}`),perms);return {type:t.slug,nodes:p.nodes.length,rows:p.rows.length,accounts:p.accounts};}),null,2));return;}
 const {config}=await import('dotenv');config({path:fileURLToPath(new URL('../.env',import.meta.url)),override:false});const target=guardDatabase(process.env,args.find(a=>a.startsWith('--confirm-db='))?.slice(13));const file=args.find(a=>a.startsWith('--report='))?.slice(9);check(!file||!existsSync(file),'Report already exists');const {PrismaClient}=await import('@prisma/client');const db=new PrismaClient();try{await verifyConnection(db,target);if(mode==='--check-db'){console.log('Verified local database: '+target+' (public schema)');return;}const opts={password:process.env.ERP_FIXTURE_PASSWORD,publish:args.includes('--publish-test-institutions'),initializePublishedFixtures:args.includes('--initialize-published-fixtures')};const result=await runSpecialized(db,{...opts,verify:mode==='--verify'});let repeat=null,verification=null;if(mode==='--apply'){if(args.includes('--repeat-check')){repeat=await runSpecialized(db,opts);check(!repeat.masters.created&&repeat.results.every(r=>!r.stats.created&&!r.changed),'Repeat execution was not idempotent');}verification=await runSpecialized(db,{...opts,verify:true});}const out=JSON.stringify({database:target,result,repeat,verification},null,2);console.log(out);if(file)writeFileSync(file,out+'\n',{flag:'wx'});}finally{await db.$disconnect();}}
if(process.argv[1]&&resolve(fileURLToPath(import.meta.url))===resolve(process.argv[1]))cli(process.argv.slice(2)).catch(e=>{console.error('Specialized hierarchy stopped: '+String(e.message).replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[database URL redacted]'));process.exitCode=1;});

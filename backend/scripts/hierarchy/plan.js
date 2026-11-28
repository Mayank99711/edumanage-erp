import {createHash} from 'node:crypto';
import {TEMPLATES, SESSION_YEAR, TEMPLATE_VERSION, normalized, walk, validateTemplates} from './catalog.js';
// Stable UUIDv5-style namespaced identifiers (RFC 9562 version/variant bits).
const namespace = Buffer.from('6af5e243d7274a08bb971879abc5368c','hex');
export function stableId(key){const bytes=createHash('sha1').update(namespace).update(`edumanage:hierarchy:v1:${key}`).digest().subarray(0,16);bytes[6]=(bytes[6]&15)|80;bytes[8]=(bytes[8]&63)|128;const h=bytes.toString('hex');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;}
export function code(kind,key){const plain=normalized(key).replaceAll(' ','-').toUpperCase();return `HSE-${kind}-${plain.slice(0,22)}-${createHash('sha256').update(key).digest('hex').slice(0,7).toUpperCase()}`.slice(0,40);}
const date = s=>new Date(`${s}T00:00:00.000Z`);
const children = (node,kind)=>node.children.filter(n=>n.kind===kind);
const collect = (nodes,kind)=>{const found=[];walk(nodes,n=>{if(n.kind===kind)found.push(n)});return found;};
const uniqueNames=nodes=>[...new Set(nodes.map(n=>n.name))];
const typeBySlug=Object.fromEntries(TEMPLATES.map(t=>[t.slug,t]));
export const coverage={
 'pre-school':{status:'Native class-based data',missing:'Uses the existing class/section engine for early-years levels; dedicated early-years screens are not added.'},
 school:{status:'Native',missing:'Subjects are class-wide, shared by sections; no section-specific curriculum.'},
 'coaching-centre':{status:'Native',missing:'Subjects belong to courses and students to batches; no subject-specific enrollment.'},
 college:{status:'Partial',missing:'Year and division/class entities absent; semester subjects are degree-wide.'},
 university:{status:'Partial',missing:'Faculty, program-course offering and course-semester relation absent; current degree/semester subject projection only.'},
 'professional-institute':{status:'Partial',missing:'Formal year entity and institution-specific runtime policy absent.'},
 'technical-vocational-institute':{status:'Partial',missing:'Trade is a category; vocational years, semesters, practical sessions and trade enrollment require native support.'},
 'skill-development-centre':{status:'Partial',missing:'Skill program is a category; modules belong to courses, not training batches; runtime policy absent.'},
 'computer-it-institute':{status:'Partial',missing:'Module-batch and practical-lab relations absent; runtime policy absent.'},
 'language-institute':{status:'Partial',missing:'Language and proficiency are categories, not dedicated progression records; runtime policy absent.'},
 'arts-cultural-academy':{status:'Partial',missing:'Art form is a category; levels are encoded in batch labels, not independent relations; runtime policy absent.'},
 'sports-academy':{status:'Partial',missing:'Sport and age group are categories; training level is a training course, team is a batch; native team/roster/progression absent.'},
 'research-institute':{status:'Template only',missing:'Research department, area, project, scholar and project membership models absent.'},
 'distance-online-learning-centre':{status:'Partial',missing:'Program is a category; online study groups are batches, module-specific online sessions and meeting links absent.'}
};
export function buildFixture(template, typeId, discoveryCategoryId){
 const t=typeof template==='string'?typeBySlug[template]:template;if(!t)throw Error('Unknown template');
 typeId??=stableId(`type:${t.slug}`);discoveryCategoryId??=stableId(`discovery:${t.slug}`);
 const rows=[], index=new Map(); const tenantKey=`fixture:${t.slug}`;const instituteId=stableId(tenantKey);
 // All seeded rows have a stable ID. Natural keys are checked before writing, never overwritten.
 function add(model,key,data,identity={},natural=identity){
  const fullKey=`${tenantKey}:${model}:${key}`, id=model==='institute'?instituteId:stableId(fullKey);
  const row={model,key:fullKey,data:{id,...data},identity,natural};
  if(index.has(id)){const old=index.get(id);if(JSON.stringify(old.data)!==JSON.stringify(row.data))throw Error(`Inconsistent seed definition: ${key}`);return id;}
  index.set(id,row);rows.push(row);return id;
 }
 function tenant(model,key,data,identity,natural=identity){return add(model,key,{instituteId,...data},{instituteId,...identity},{instituteId,...natural});}
 const slug=`erp-hierarchy-demo-${t.slug}`;
 add('institute','root',{slug,name:`${t.fixture} (Test)`,typeId,categoryId:discoveryCategoryId,academicMode:t.mode,location:'Noida, Uttar Pradesh',description:`Synthetic ${t.name} for EduManage academic hierarchy verification. Not a real institution.`,approved:false,published:false,featured:false},{slug,typeId,categoryId:discoveryCategoryId,academicMode:t.mode},{slug});
 const y=SESSION_YEAR, start=date(`${y}-04-01`), end=date(`${y+1}-03-31`);
 let sessionId=null;
 if(t.projection!=='research'){
  const sc=`HSE-${y}-${y+1}`;
  sessionId=tenant('academicSession','session',{name:`${y}-${y+1}`,code:sc,startDate:start,endDate:end,active:true,closed:false},{code:sc},{code:sc});
 }
 const subject=(name)=>{const c=code('SUB',name);return tenant('academicSubject',name,{name,code:c,description:`Curriculum subject: ${name}`,active:true},{code:c});};
 const category=(name,parent=null,key=name)=>{const c=code('CAT',key);return tenant('operationalCategory',key,{name,code:c,type:'COURSE',description:`Academic course classification: ${name}`,parentId:parent,active:true},{type:'COURSE',code:c,parentId:parent},{type:'COURSE',code:c});};
 const course=(name,cat=null,key=name,days=180)=>{const c=code('CRS',key);return tenant('academicCourse',key,{name,code:c,description:`Structured ${name} learning program`,durationDays:days,categoryId:cat,categoryType:'COURSE',active:true},{code:c,categoryId:cat},{code:c});};
 const batch=(courseId,name,key=name,days=180)=>{const c=code('BAT',key);const last=new Date(Math.min(+end,+start+(days-1)*86400000));return tenant('courseBatch',`${courseId}:${key}`,{courseId,sessionId,name,code:c,capacity:30,startDate:start,endDate:last,active:true},{courseId,sessionId,code:c});};
 const module=(courseId,name,pos)=>tenant('curriculumModule',`${courseId}:${name}`,{courseId,title:name,description:`Learning outcomes and instruction for ${name}.`,position:pos,active:true},{courseId},{courseId,title:name});
 const courseSubject=(courseId,name)=>{const subjectId=subject(name);return tenant('courseSubject',`${courseId}:${subjectId}`,{courseId,subjectId},{courseId,subjectId});};
 function categoryCourse(root,c,categoryId){return course(c.name,categoryId,`${root.name}:${c.name}`);}
 if(t.projection==='school'){
  for(const level of t.samples){const c=code('CLS',level.name),classId=tenant('academicClass',level.name,{sessionId,name:level.name,code:c,active:true},{sessionId,code:c});
   for(const s of level.children)tenant('academicSection',`${classId}:${s.name}`,{classId,name:s.name,code:s.name,capacity:level.kind==='Level'?20:35,active:true},{classId,code:s.name});
   for(const name of uniqueNames(collect(level.children,'Subject'))){const subjectId=subject(name);tenant('classSubject',`${classId}:${subjectId}`,{classId,subjectId},{classId,subjectId});}
  }
 }else if(t.projection==='coaching'){
  const cat=category('Competitive Examinations');
  for(const c of t.samples){const courseId=course(c.name,cat,c.name,240);
   for(const name of uniqueNames(collect(c.children,'Subject')))courseSubject(courseId,name);
   for(const b of c.children){const batchId=batch(courseId,b.name,b.name,240);
    // Learners are enrolled in the batch, not duplicated for each subject.
    for(const fullName of uniqueNames(collect(b.children,'Student'))){const key=`${c.name}:${b.name}:${fullName}`;const studentCode=code('STU',key),email=`${normalized(fullName).replaceAll(' ','.')}.${createHash('sha256').update(key).digest('hex').slice(0,8)}@hierarchy.example.test`;
     const userId=add('user',key,{email,fullName,status:'PENDING',platformRole:'USER'},{email,platformRole:'USER'},{email});
     const phone='0000000000', dateOfBirth=date(`${['JEE','NEET'].includes(c.name)?2008:2003}-08-15`), address='Synthetic test address, Noida';
     const studentId=add('studentProfile',key,{userId,fullName,phone,dateOfBirth,address},{userId});
     tenant('tenantMembership',key,{userId,role:'STUDENT',status:'PENDING'},{userId,role:'STUDENT'},{userId});
     // Match the real admission lifecycle and the SQL-only CHECK constraint in Phase 1.1.
     // This is synthetic fixture provenance, not an actual staff approval or identity verification.
     const applicationNo=code('ADM',key), submittedAt=new Date(+start-3*86400000), reviewAt=new Date(+start-2*86400000), approvedAt=new Date(+start-86400000);
     const applicationId=tenant('admissionApplication',key,{applicationNo,applicantName:fullName,email,phone,dateOfBirth,address,sessionId,courseId,status:'APPROVED',reviewRemarks:'Synthetic hierarchy test fixture; not a real admission.',reviewedBy:null,reviewedAt:approvedAt,createdAt:submittedAt},{applicationNo,email,sessionId,courseId,status:'APPROVED'},{applicationNo});
     for(const [previousStatus,newStatus,createdAt] of [[null,'PENDING',submittedAt],['PENDING','UNDER_REVIEW',reviewAt],['UNDER_REVIEW','APPROVED',approvedAt]]){
      tenant('admissionStatusHistory',`${key}:${newStatus}`,{applicationId,previousStatus,newStatus,createdAt,changedBy:null,remarks:'Synthetic hierarchy test fixture lifecycle.'},{applicationId,previousStatus,newStatus},{applicationId,newStatus});
     }
     tenant('studentEnrollment',key,{studentId,applicationId,previousEnrollmentId:null,studentCode,sessionId,courseId,batchId,status:'ACTIVE',enrolledAt:start},{studentId,applicationId,previousEnrollmentId:null,studentCode,sessionId,courseId,batchId},{studentCode});
    }
   }
  }
 }else if(['college','university'].includes(t.projection)){
  const departments=t.projection==='university'?t.samples.flatMap(f=>f.children.map(d=>({d,key:`${f.name}:${d.name}`}))):t.samples.map(d=>({d,key:d.name}));
  for(const {d,key} of departments){const dc=code('DEP',key),departmentId=tenant('collegeDepartment',key,{name:d.name,code:dc},{code:dc});
   for(const p of d.children){const semMap=new Map();
    if(t.projection==='university'){for(const c of p.children)for(const s of c.children){const number=Number(s.name.split(' ').at(-1));if(!semMap.has(number))semMap.set(number,new Set());semMap.get(number).add(c.name);}}
    else {for(const s of collect(p.children,'Semester'))semMap.set(Number(s.name.split(' ').at(-1)),new Set(uniqueNames(collect(s.children,'Subject'))));}
    const degreeCode=code('DEG',`${key}:${p.name}`),degreeId=tenant('collegeDegree',`${key}:${p.name}`,{departmentId,name:p.name,code:degreeCode,semesterCount:semMap.size},{departmentId,code:degreeCode,semesterCount:semMap.size},{code:degreeCode});
    for(const [number,subjects] of [...semMap.entries()].sort((a,b)=>a[0]-b[0])){const odd=number%2===1;const semesterId=tenant('collegeSemester',`${degreeId}:${number}`,{degreeId,sessionId,number,startOn:odd?start:date(`${y}-10-01`),endOn:odd?date(`${y}-09-30`):end},{degreeId,sessionId,number});
     for(const name of subjects){const subjectId=subject(name);tenant('collegeSemesterSubject',`${semesterId}:${subjectId}`,{semesterId,subjectId,credits:3},{semesterId,subjectId});}
    }
   }
  }
 }else if(t.projection==='vocational'){
  for(const trade of t.samples){const cat=category(trade.name);for(const c of trade.children)course(c.name,cat,`${trade.name}:${c.name}`,collect(c.children,'Year').length*365);}
 }else if(t.projection==='skill'){
  for(const p of t.samples){const cat=category(p.name);for(const c of p.children){const courseId=categoryCourse(p,c,cat);for(const [i,name] of uniqueNames(collect(c.children,'Module')).entries())module(courseId,name,i+1);for(const b of c.children)batch(courseId,b.name);}}
 }else if(t.projection==='computer'){
  const cat=category('Computer and IT Training');for(const c of t.samples){const courseId=course(c.name,cat);for(const [i,m] of c.children.entries())module(courseId,m.name,i+1);for(const name of uniqueNames(collect(c.children,'Batch')))batch(courseId,name);}
 }else if(t.projection==='language'){
  for(const l of t.samples){const root=category(l.name);for(const level of l.children){const sub=category(level.name,root,`${l.name}:${level.name}`);for(const c of level.children){const courseId=categoryCourse(l,c,sub);for(const b of c.children)batch(courseId,b.name);}}}
 }else if(t.projection==='arts'){
  for(const a of t.samples){const cat=category(a.name);for(const c of a.children){const courseId=categoryCourse(a,c,cat);for(const l of c.children)for(const b of l.children)batch(courseId,`${l.name} - ${b.name}`);}}
 }else if(t.projection==='sports'){
  for(const s of t.samples){const root=category(s.name);for(const a of s.children){const sub=category(a.name,root,`${s.name}:${a.name}`);for(const l of a.children){const courseId=course(`${s.name} - ${a.name} - ${l.name}`,sub);for(const b of l.children)batch(courseId,b.name);}}}
 }else if(t.projection==='online'){
  for(const p of t.samples){const cat=category(p.name);for(const c of p.children){const courseId=categoryCourse(p,c,cat);for(const [i,m] of c.children.entries())module(courseId,m.name,i+1);for(const name of uniqueNames(collect(c.children,'Online Class / Study Group')).filter(n=>n==='Peer Study Group'))batch(courseId,name);}}
 }
 return {slug:t.slug,instituteId,rows,coverage:coverage[t.slug]};
}
// Validate every foreign key in planned native records, before touching a database.
const refs={instituteId:'institute',sessionId:'academicSession',classId:'academicClass',sectionId:'academicSection',courseId:'academicCourse',subjectId:'academicSubject',categoryId:'operationalCategory',parentId:'operationalCategory',departmentId:'collegeDepartment',degreeId:'collegeDegree',semesterId:'collegeSemester',userId:'user',studentId:'studentProfile',batchId:'courseBatch',applicationId:'admissionApplication',previousEnrollmentId:'studentEnrollment'};
export function validateFixture(fixture){
 const seen=new Map(), naturalKeys=new Set();
 for(const row of fixture.rows){
  const d=row.data;
  if(seen.has(d.id))throw Error('Duplicate planned ID');
  const naturalKey=row.model+':'+JSON.stringify(row.natural);
  if(naturalKeys.has(naturalKey))throw Error(`Duplicate planned natural key: ${row.key}`);
  naturalKeys.add(naturalKey);
  for(const [field,model] of Object.entries(refs)){
   if(d[field]==null||(row.model==='institute'&&field==='categoryId'))continue;
   const p=seen.get(d[field]);
   if(!p||p.model!==model)throw Error(`Missing parent ${field}: ${row.key}`);
   if(p.data.instituteId&&p.data.instituteId!==fixture.instituteId)throw Error('Foreign tenant parent');
  }
  if(d.instituteId&&d.instituteId!==fixture.instituteId)throw Error('Wrong fixture tenant');
  if(row.model==='courseBatch'){
   const session=seen.get(d.sessionId).data;
   if(+d.startDate<+session.startDate||+d.endDate>+session.endDate||+d.endDate<=+d.startDate)throw Error('Batch dates outside session');
  }
  if(row.model==='collegeSemester'){
   const degree=seen.get(d.degreeId).data,session=seen.get(d.sessionId).data;
   if(d.number<1||d.number>degree.semesterCount||+d.startOn<+session.startDate||+d.endOn>+session.endDate||+d.endOn<=+d.startOn)throw Error('Invalid semester or session dates');
  }
  if(row.model==='studentEnrollment'){
   // Current seed fixtures are initial admissions, not academic promotions.
   const refsCount=Number(d.applicationId!=null)+Number(d.previousEnrollmentId!=null);
   if(refsCount!==1)throw Error('StudentEnrollment_admission_or_promotion: exactly one admission or promotion reference is required');
   const batch=seen.get(d.batchId)?.data,student=seen.get(d.studentId)?.data;
   const admission=seen.get(d.applicationId)?.data, user=seen.get(student?.userId)?.data;
   if(!admission||admission.status!=='APPROVED'||admission.instituteId!==d.instituteId||admission.sessionId!==d.sessionId||admission.courseId!==d.courseId||admission.email!==user?.email||admission.applicantName!==student?.fullName||+admission.reviewedAt>+d.enrolledAt)throw Error('Enrollment must reference its approved admission for the same student, course, session and tenant');
   if(!batch||batch.courseId!==d.courseId||batch.sessionId!==d.sessionId)throw Error('Enrollment and batch do not match');
   if(![...seen.values()].some(r=>r.model==='tenantMembership'&&r.data.userId===student.userId&&r.data.instituteId===d.instituteId&&r.data.role==='STUDENT'))throw Error('Student tenant membership missing');
  }
  seen.set(d.id,row);
 }
 return true;
}
export function planSummary(){validateTemplates();return {version:TEMPLATE_VERSION,session:`${SESSION_YEAR}-${SESSION_YEAR+1}`,types:TEMPLATES.map(t=>{const fixture=buildFixture(t);validateFixture(fixture);const nodes={},native={};walk(t.samples,n=>{nodes[n.kind]=(nodes[n.kind]||0)+1;});for(const r of fixture.rows)native[r.model]=(native[r.model]||0)+1;return {slug:t.slug,name:t.name,levels:t.hierarchy,templateNodes:nodes,nativeRows:native,nativeTotal:fixture.rows.length,...fixture.coverage};})};}

// Portable master-template export: each entry has a stable identity, parent identity,
// kind, display order and a human-readable path. Kept in source until schema approval.
export function templateManifest(){
 validateTemplates();
 return TEMPLATES.map((t,position)=>{
  const nodes=[];
  const pathKey=p=>p.map(x=>`${x.kind}:${normalized(x.name)}`).join('/');
  walk(t.samples,(node,path,i)=>{const key=`${t.slug}:${pathKey(path)}`;nodes.push({id:stableId(`template-node:${key}`),parentId:path.length>1?stableId(`template-node:${t.slug}:${pathKey(path.slice(0,-1))}`):null,kind:node.kind,name:node.name,code:code('TPL',key),displayOrder:i+1,depth:path.length,description:path.length>1?`${node.name} within ${path.at(-2).name}`:`${node.name} in ${t.name}`,path:path.map(x=>x.name)});});
  return {typeSlug:t.slug,typeName:t.name,version:TEMPLATE_VERSION,displayOrder:position+1,hierarchy:t.hierarchy,nodes};
 });
}

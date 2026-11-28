import {TEMPLATES} from './catalog.js';
import {buildFixture,stableId,code} from './plan.js';
import {ensureRow,runSeeder} from './runner.js';
import {PERMISSIONS} from '../../src/modules/access/permission-catalogue.js';
import {hashPassword,verifyPassword} from '../../src/modules/access/crypto.js';

// Fixed testing dates deliberately match the 2026-27 hierarchy fixture.
// Re-running on another day must not silently create another set of financial records.
export const AS_OF='2026-11-27';
export const SUPPORTED=['pre-school','school','coaching-centre','college','university'];
const now=new Date(`${AS_OF}T00:00:00Z`), day=n=>new Date(+now+n*86400000);
const txOptions={isolationLevel:'Serializable',maxWait:10000,timeout:120000};
const roleCodes=['dashboard.view','attendance.view','attendance.approve','timetable.view','examinations.view','examinations.create','examinations.update','examinations.publish','assignments.view','assignments.create','assignments.update','assignments.evaluate','online_tests.view','online_tests.create','online_tests.update','online_tests.publish','leave.view','leave.create'];
const coachingCodes=['lms.view','lms.create','lms.update','lms.publish'];
const staffCodes=['dashboard.view','leave.view','leave.create'];
const stats=()=>({created:0,reused:0,verified:0});
const fail=m=>{throw Error(m)};
const identityMatch=(r,d)=>Object.entries(d).every(([k,v])=>r[k]===v);
export function operationalPlan(template,type,permissionIds){
 const t=typeof template==='string'?TEMPLATES.find(t=>t.slug===template):template;
 if(!SUPPORTED.includes(t?.slug))fail('Unsupported operational hierarchy');
 const base=buildFixture(t,type.id,type.categoryId), root=base.rows[0].data, instituteId=base.instituteId;
 const all=new Map(base.rows.map(r=>[r.data.id,r])), rows=[], accounts=[];
 function add(model,key,data,identity,natural=identity){
  const id=stableId(`functional:v1:${t.slug}:${model}:${key}`), row={model,key:`${t.slug}:${model}:${key}`,data:{id,...data},identity,natural};
  if(all.has(id))fail('Duplicate fixture identity');all.set(id,row);rows.push(row);return id;
 }
 const tenant=(model,key,data,identity={},natural=identity)=>add(model,key,{instituteId,...data},{instituteId,...identity},{instituteId,...natural});
 const list=m=>base.rows.filter(r=>r.model===m).map(r=>r.data);
 const session=list('academicSession')[0]; const sessionId=session.id;
 const branchId=tenant('branch','main',{name:'Main teaching campus (Test)',code:'HSE-OPS-MAIN',city:'Noida',state:'Uttar Pradesh',active:true},{code:'HSE-OPS-MAIN'});
 const person=(role,label,tenantRole)=>{const email=`${role}.${t.slug}@hierarchy.example.test`;const userId=add('user',role,{email,fullName:label,status:'ACTIVE',platformRole:'USER',emailVerifiedAt:now},{email,platformRole:'USER',status:'ACTIVE'},{email});const membershipId=tenant('tenantMembership',role,{userId,role:tenantRole,status:'ACTIVE'},{userId,role:tenantRole,status:'ACTIVE'},{userId});accounts.push({role,email,instituteId});return {userId,membershipId,email,label};};
 const admin=person('admin','Synthetic Institute Administrator','INSTITUTE_ADMIN');
 const teacher=person('teacher','Synthetic Academic Instructor','EMPLOYEE');
 const staff=person('staff','Synthetic Campus Coordinator','EMPLOYEE');
 const parent=person('parent','Synthetic Guardian','PARENT');
 const employee=(person,key,designation,permissions)=>{
  const roleCode=`HSE-OPS-${key.toUpperCase()}`;
  const roleId=tenant('instituteRole',key,{name:designation+' (Test)',code:roleCode,active:true},{code:roleCode,active:true},{code:roleCode});
  for(const p of permissions){if(!permissionIds[p])fail(`Required permission missing: ${p}`);const permissionId=permissionIds[p];add('rolePermission',`${key}:${p}`,{roleId,permissionId},{roleId,permissionId});}
  tenant('membershipRole',key,{membershipId:person.membershipId,roleId},{membershipId:person.membershipId,roleId});
  return tenant('employee',key,{membershipId:person.membershipId,branchId,employeeCode:roleCode,department:key==='teacher'?'Academic instruction':'Campus administration',designation,joiningDate:day(-120),active:true},{membershipId:person.membershipId,branchId,employeeCode:roleCode,active:true},{employeeCode:roleCode});
 };
 const teacherId=employee(teacher,'teacher','Teacher',[...roleCodes,...(t.mode==='COACHING'?coachingCodes:[])]),staffId=employee(staff,'staff','Office Staff',staffCodes);
 const guardianId=add('guardianProfile','parent',{userId:parent.userId,fullName:parent.label,phone:'0000000000'},{userId:parent.userId});
 let intake,placement,group,subjectId,program;
 if(t.mode==='SCHOOL'){
  const cl=list('academicClass').find(r=>r.name===(t.slug==='pre-school'?'Nursery':'Class 10'));
  const section=list('academicSection').find(r=>r.classId===cl.id);program=cl.name;intake={classId:cl.id};placement={...intake,sectionId:section.id};group={sectionId:section.id};
  if(t.slug==='pre-school'){
   subjectId=tenant('academicSubject','early-learning',{name:'Early language and creative play',code:'HSE-OPS-EARLY',description:'Age-appropriate story, listening and play activities.',active:true},{code:'HSE-OPS-EARLY'});
   tenant('classSubject','early-learning',{classId:cl.id,subjectId},{classId:cl.id,subjectId});
  }else{const preferred=list('academicSubject').find(r=>r.name==='Mathematics');subjectId=list('classSubject').find(r=>r.classId===cl.id&&r.subjectId===preferred?.id)?.subjectId??list('classSubject').find(r=>r.classId===cl.id).subjectId;}
 }else if(t.mode==='COACHING'){
  const course=list('academicCourse').find(r=>r.name==='JEE');program=course.name;intake={courseId:course.id};
  // The original April 240-day fixture batch ended on 26 Nov. Do not edit it.
  const batchId=tenant('courseBatch','winter-batch',{courseId:course.id,sessionId,name:'JEE Winter revision batch (Test)',code:'HSE-OPS-WINTER',capacity:30,startDate:day(-26),endDate:session.endDate,active:true},{courseId:course.id,sessionId,code:'HSE-OPS-WINTER'});
  placement={...intake,batchId};group={batchId};subjectId=list('courseSubject').find(r=>r.courseId===course.id).subjectId;
  tenant('courseInstructor','teacher',{courseId:course.id,employeeId:teacherId},{courseId:course.id,employeeId:teacherId});
  const moduleId=tenant('curriculumModule','revision',{courseId:course.id,title:'JEE revision: core problem solving (Test)',description:'Concept revision and worked problems.',position:1,active:true},{courseId:course.id},{courseId:course.id,title:'JEE revision: core problem solving (Test)'});
  tenant('learningMaterial','lesson',{moduleId,title:'Dimensional analysis and units',type:'TEXT',textContent:'A physical quantity consists of a numerical value and a unit. Check dimensions before substituting values into a formula.',position:1,published:true,active:true},{moduleId,title:'Dimensional analysis and units'});
 }else{
  const degree=list('collegeDegree')[0], semester=list('collegeSemester').find(r=>r.degreeId===degree.id&&r.number===2);
  program=`${degree.name} - Semester ${semester.number}`;intake=placement=group={collegeSemesterId:semester.id};subjectId=list('collegeSemesterSubject').find(r=>r.semesterId===semester.id).subjectId;
 }
 if(!subjectId||Object.keys(group).length!==1)fail('No valid assigned academic group');
 tenant('attendanceReviewer','teacher',{employeeId:teacherId,...group},{employeeId:teacherId,...group});
 const feeStructureId=tenant('feeStructure','tuition',{name:'Tuition fee - testing',amountPaise:350000,active:true},{name:'Tuition fee - testing'});
 const titleId=tenant('libraryTitle','book',{title:t.slug==='pre-school'?'Stories and rhymes':'Academic learning handbook',author:'Synthetic learning resources',catalogCode:'HSE-OPS-BOOK',copies:8,active:true},{catalogCode:'HSE-OPS-BOOK'});
 const routeId=tenant('transportRoute','route',{name:'Test campus shuttle',vehicleNumber:'TEST-VEHICLE-01',capacity:20,pickupDetails:'Synthetic pickup point'}, {name:'Test campus shuttle'});
 const roomId=t.slug==='pre-school'?null:tenant('hostelRoom','room',{building:'Test residence',roomNumber:'101',capacity:4},{building:'Test residence',roomNumber:'101'});
 const dob=new Date(t.slug==='pre-school'?'2022-08-15T00:00:00Z':t.mode==='SCHOOL'?'2011-08-15T00:00:00Z':t.mode==='COACHING'?'2008-08-15T00:00:00Z':'2006-08-15T00:00:00Z');
 const enrollments=[];
 for(const [index,label] of ['Aditi Test Learner','Rohan Test Learner'].entries()){
  const key=`student${index+1}`,p=person(key,label,'STUDENT');
  const studentId=add('studentProfile',key,{userId:p.userId,fullName:p.label,phone:'0000000000',dateOfBirth:dob,address:'Synthetic testing address, Noida'},{userId:p.userId});
  const applicationNo=code('OPSADM',`${t.slug}:${key}`),studentCode=code('OPSSTU',`${t.slug}:${key}`);
  const applicationId=tenant('admissionApplication',key,{applicationNo,applicantName:p.label,email:p.email,phone:'0000000000',dateOfBirth:dob,address:'Synthetic testing address, Noida',sessionId,...intake,status:'APPROVED',reviewedBy:null,reviewedAt:day(-22),reviewRemarks:'Synthetic fixture approval, not a real identity verification.',createdAt:day(-24),guardianName:parent.label,guardianRelationship:'OTHER',guardianPhone:'0000000000',guardianEmail:parent.email},{applicationNo,email:p.email,sessionId,...intake},{applicationNo});
  for(const [prev,next,offset] of [[null,'PENDING',-24],['PENDING','UNDER_REVIEW',-23],['UNDER_REVIEW','APPROVED',-22]])tenant('admissionStatusHistory',`${key}:${next}`,{applicationId,previousStatus:prev,newStatus:next,createdAt:day(offset),remarks:'Synthetic test lifecycle'},{applicationId,previousStatus:prev,newStatus:next},{applicationId,newStatus:next});
  const enrollmentId=tenant('studentEnrollment',key,{studentId,applicationId,previousEnrollmentId:null,studentCode,sessionId,...placement,status:'ACTIVE',enrolledAt:day(-21)},{studentId,applicationId,previousEnrollmentId:null,studentCode,sessionId,...placement},{studentCode});enrollments.push(enrollmentId);
  tenant('studentGuardian',key,{enrollmentId,guardianId,relationship:'OTHER',primaryContact:true,active:true},{enrollmentId,guardianId});
  for(const [offset,status] of [[-3,'PRESENT'],[-2,'LATE'],[-1,index===0?'PRESENT':'ABSENT']])tenant('studentAttendance',`${key}:${offset}`,{enrollmentId,day:day(offset),status,remarks:'Synthetic attendance'},{enrollmentId},{enrollmentId,day:day(offset)});
  for(const [number,due,paid] of [[1,-10,350000],[2,7,100000],[3,-1,0]]){
   const chargeId=tenant('feeCharge',`${key}:${number}`,{enrollmentId,structureId:feeStructureId,title:`Tuition installment ${number} (Test)`,installment:number,amountPaise:350000,dueDate:day(due)},{enrollmentId,structureId:feeStructureId,installment:number});
   if(index===0&&number===3)tenant('feePaymentPreference','cash-request',{chargeId,method:'CASH',status:'REQUESTED',requestedBy:parent.userId,requesterRole:'PARENT'},{chargeId});
   if(paid){const receiptNo=code('OPSRCPT',`${t.slug}:${key}:${number}`),requestKey=stableId(`functional:cash:${t.slug}:${key}:${number}`);tenant('feePayment',`${key}:${number}`,{chargeId,receiptNo,requestKey,amountPaise:paid,method:'CASH',reference:'SYNTHETIC-TEST-NOT-REAL-PAYMENT',receivedAt:day(-12)},{chargeId,receiptNo,requestKey,amountPaise:paid},{receiptNo});}
  }
  if(index===0){tenant('libraryLoan','loan',{titleId,enrollmentId,dueOn:day(14)},{titleId,enrollmentId});tenant('transportAssignment','ride',{routeId,enrollmentId},{routeId,enrollmentId});if(roomId)tenant('hostelAllocation','room',{roomId,enrollmentId},{roomId,enrollmentId});}
  if(t.slug!=='pre-school')tenant('studentCertificate',key,{enrollmentId,title:'Participation certificate (Test)',certificateNo:code('OPSCERT',`${t.slug}:${key}`),status:index===0?'ISSUED':'DRAFT',...(index===0?{issuedAt:day(-1)}:{})},{enrollmentId,certificateNo:code('OPSCERT',`${t.slug}:${key}`)});
 }
 const pendingNo=code('OPSADM',`${t.slug}:pending`);tenant('admissionApplication','pending',{applicationNo:pendingNo,applicantName:'Synthetic Pending Applicant',email:`applicant.${t.slug}@hierarchy.example.test`,phone:'0000000000',dateOfBirth:dob,address:'Synthetic test address',sessionId,...intake,status:'PENDING'},{applicationNo:pendingNo},{applicationNo:pendingNo});
 // The pending admission also has a status history, exactly as the normal workflow.
 const pendingId=rows.at(-1).data.id;tenant('admissionStatusHistory','pending',{applicationId:pendingId,newStatus:'PENDING',remarks:'Synthetic pending application'},{applicationId:pendingId,newStatus:'PENDING'});
 tenant('employeeAttendance','teacher',{employeeId:teacherId,day:day(-1),status:'PRESENT'},{employeeId:teacherId},{employeeId:teacherId,day:day(-1)});
 tenant('employeeAttendance','staff',{employeeId:staffId,day:day(-1),status:'PRESENT'},{employeeId:staffId},{employeeId:staffId,day:day(-1)});
 for(const offset of [0,3,4])tenant('scheduledLesson',`lesson:${offset}`,{employeeId:teacherId,subjectId,...group,day:day(offset),startMinute:540,endMinute:600,room:'Test classroom A',roomKey:'test classroom a'},{employeeId:teacherId,subjectId,...group},{employeeId:teacherId,...group,day:day(offset),startMinute:540});
 if(t.slug!=='pre-school'){
  const examId=tenant('academicWork','exam',{kind:'EXAM',title:'Topic assessment (Test)',instructions:'Demonstrate understanding of the assigned subject.',employeeId:teacherId,subjectId,...group,dueAt:day(-4),maxMarks:100,published:true,resultsPublished:true},{kind:'EXAM',employeeId:teacherId,subjectId,...group},{title:'Topic assessment (Test)',...group});
  for(const [i,enrollmentId] of enrollments.entries())tenant('academicResult',`exam:${i}`,{workId:examId,enrollmentId,score:82-i*9,gradedAt:day(-3),feedback:'Synthetic assessment result'},{workId:examId,enrollmentId});
  tenant('academicWork','online',{kind:'EXAM',title:'Online practice test (Test)',instructions:'Select the correct option.',employeeId:teacherId,subjectId,...group,dueAt:day(7),maxMarks:10,examMode:'ONLINE',durationMinutes:30,passingMarks:5,questions:[{type:'MCQ',prompt:'Which action helps check understanding?',marks:10,options:['Review an example','Ignore feedback','Skip all practice','Guess without reading'],correctOption:0}],published:true},{kind:'EXAM',employeeId:teacherId,subjectId,...group},{title:'Online practice test (Test)',...group});
 }
 tenant('academicWork','assignment',{kind:'ASSIGNMENT',title:t.slug==='pre-school'?'Draw and describe a picture (Test)':'Practice assignment (Test)',instructions:'Complete the age-appropriate classroom activity.',employeeId:teacherId,subjectId,...group,dueAt:day(7),maxMarks:20,published:true},{kind:'ASSIGNMENT',employeeId:teacherId,subjectId,...group},{title:t.slug==='pre-school'?'Draw and describe a picture (Test)':'Practice assignment (Test)',...group});
 tenant('staffLeave','leave',{employeeId:staffId,startOn:day(4),endOn:day(5),reason:'Synthetic leave request'},{employeeId:staffId},{employeeId:staffId,startOn:day(4),endOn:day(5)});
 const salaryId=tenant('salaryPlan','teacher',{employeeId:teacherId,basePaise:3000000,allowancePaise:200000,deductionPaise:100000,effectiveMonth:'2026-11'},{employeeId:teacherId,effectiveMonth:'2026-11'});
 tenant('payrollRecord','teacher',{employeeId:teacherId,planId:salaryId,month:'2026-11',grossPaise:3200000,deductionPaise:100000,netPaise:3100000,status:'DRAFT'},{employeeId:teacherId,planId:salaryId,month:'2026-11'},{employeeId:teacherId,month:'2026-11'});
 const staffSalaryId=tenant('salaryPlan','staff',{employeeId:staffId,basePaise:2200000,allowancePaise:150000,deductionPaise:50000,effectiveMonth:'2026-11'},{employeeId:staffId,effectiveMonth:'2026-11'});
 tenant('payrollRecord','staff',{employeeId:staffId,planId:staffSalaryId,month:'2026-11',grossPaise:2350000,deductionPaise:50000,netPaise:2300000,status:'PAID',paidAt:now,paymentReference:'SYNTHETIC-TEST-NOT-REAL-SALARY'},{employeeId:staffId,planId:staffSalaryId,month:'2026-11'},{employeeId:staffId,month:'2026-11'});
 tenant('expenseRecord','supplies',{title:'Classroom supplies (Test)',category:'Office',amountPaise:150000,expenseOn:now,status:'PENDING'},{title:'Classroom supplies (Test)'});
 tenant('instituteNotice','notice',{title:'Welcome to the synthetic test workspace',body:'This is a fictional notice for testing. No real institution or student information is used.',audience:'ALL',status:'PUBLISHED',publishedAt:now},{title:'Welcome to the synthetic test workspace'});
 for(const [i,[title,content]] of [['About: Overview',`Fictional ${t.name} for local ERP testing only.`],['About: Mission','Practice educational workflows with synthetic records.'],['Faculty: Test teaching team','Synthetic Academic Instructor | Academic instruction'],['Facilities: Teaching campus','Sample classrooms, reading resources and campus services.'],['Contact: Email',`office.${t.slug}@example.test`]].entries())tenant('publicSection',title,{title,content,published:true,displayOrder:i+1},{title});
 return {type:t.slug,root,rows,accounts,program,all};
}

// Publication is deliberately restricted to the five supported native modes, and only
// to exact reserved fixture identities. Never activate an existing real master type.
async function publishFixture(tx,template,type,root,{verify=false}={}){
 const t=(await tx.instituteType.findMany({where:{id:type.id}}))[0];
 const c=(await tx.discoveryCategory.findMany({where:{id:type.categoryId}}))[0];
 const i=(await tx.institute.findMany({where:{id:root.id}}))[0];
 if(!t||!c||!i||c.typeId!==t.id||c.parentId!==null||!identityMatch(i,{slug:root.slug,typeId:root.typeId,categoryId:root.categoryId,academicMode:root.academicMode,name:root.name,description:root.description}))fail(`Publication refused: ${template.slug} reserved fixture identity changed`);
 const canActivateType=t.id===stableId(`type:${template.slug}`)&&t.slug===template.slug&&t.name===template.name;
 const canActivateCategory=c.id===stableId(`discovery:${template.slug}`)&&c.slug===`hse-${template.slug}`&&c.name===template.category;
 if(!t.active&&!canActivateType||!c.active&&!canActivateCategory)return {visible:false,reason:'Existing master type/category inactive; Super Admin must explicitly enable it.'};
 if(verify){if(!t.active||!c.active||!i.approved||!i.published)fail(`Publication not verified for ${template.slug}`);return {visible:true,changed:0};}
 let changed=0;
 if(!t.active){const r=await tx.instituteType.updateMany({where:{id:t.id,slug:t.slug,name:t.name,active:false},data:{active:true}});if(r.count!==1)fail('Master type changed concurrently');changed++;}
 if(!c.active){const r=await tx.discoveryCategory.updateMany({where:{id:c.id,typeId:t.id,parentId:null,slug:c.slug,name:c.name,active:false},data:{active:true}});if(r.count!==1)fail('Category changed concurrently');changed++;}
 if(!i.approved||!i.published){const r=await tx.institute.updateMany({where:{id:i.id,slug:root.slug,typeId:root.typeId,categoryId:root.categoryId,academicMode:root.academicMode,name:root.name,description:root.description,approved:i.approved,published:i.published},data:{approved:true,published:true}});if(r.count!==1)fail('Fixture changed concurrently');changed++;await tx.auditLog.create({data:{instituteId:i.id,action:'SYNTHETIC_FIXTURE_PUBLISHED',entityType:'Institute',entityId:i.id,metadata:{purpose:'local acceptance test',synthetic:true}}});}
 return {visible:true,changed};
}
export async function runFunctional(db,{password,publish=false,verify=false,passwordHasher=hashPassword,passwordVerifier=verifyPassword,hierarchyPasswordFactory}={}){
 if(!verify&&(typeof password!=='string'||password.length<16||password.length>128))fail('Set ERP_FIXTURE_PASSWORD to a new test-only password of 16-128 characters.');
 const hierarchy=await runSeeder(db,{scope:'all',verify,makePassword:hierarchyPasswordFactory});
 const permissions=await db.$transaction(async tx=>{
  const ids={},count=stats();
  // Existing permission definitions must not be overwritten. Only create missing catalog entries.
  for(const p of PERMISSIONS){const found=await tx.permission.findMany({where:{OR:[{code:p.code},{module:p.module,action:p.action}]},take:3});if(found.length>1||found.length===1&&!identityMatch(found[0],{code:p.code,module:p.module,action:p.action}))fail(`Conflicting permission ${p.code}`);if(found.length){ids[p.code]=found[0].id;count[verify?'verified':'reused']++;}else{if(verify)fail(`Missing permission ${p.code}`);const row=await tx.permission.create({data:{id:stableId(`functional:permission:${p.code}`),...p}});ids[p.code]=row.id;count.created++;}}
  return {ids,stats:count};
 },txOptions);
 const results=[];
 for(const slug of SUPPORTED){const template=TEMPLATES.find(t=>t.slug===slug),type=hierarchy.master.types.find(t=>t.template===slug),plan=operationalPlan(template,type,permissions.ids);
  try{results.push(await db.$transaction(async tx=>{
   const count=stats();const root=(await tx.institute.findMany({where:{id:plan.root.id}}))[0];
   if(!root||!identityMatch(root,{slug:plan.root.slug,typeId:type.id,categoryId:type.categoryId,academicMode:template.mode,name:plan.root.name,description:plan.root.description}))fail('Reserved fixture institute changed; no operational data written.');
   for(const row of plan.rows){
    const inserted=await ensureRow(tx,row,count,{verify,makePassword:()=>passwordHasher(password)});
    // A rerun must not reset an account password or silently advertise unusable credentials.
    if(!verify&&row.model==='user'&&!(await passwordVerifier(password,inserted.passwordHash)))fail(`Test account ${row.data.email} uses a different password. Use the original test password; existing credentials will not be changed.`);
   }
   const visibility=publish?await publishFixture(tx,template,type,plan.root,{verify}):{visible:root.approved&&root.published,changed:0};
   return {type:slug,instituteId:plan.root.id,name:plan.root.name,slug:plan.root.slug,program:plan.program,stats:count,visibility,accounts:plan.accounts,nativeRows:plan.rows.length};
  },txOptions));}catch(e){throw Error(`Operational fixture ${slug} failed. Earlier transactions may have committed; rerun safely after resolving: ${e.message}`);}
 }
 const total=stats();for(const s of [hierarchy.stats,permissions.stats,...results.map(r=>r.stats)])for(const key of Object.keys(total))total[key]+=s[key];
 return {asOf:AS_OF,stats:total,hierarchy:hierarchy.stats,permissions:permissions.stats,results,notOperational:TEMPLATES.filter(t=>!SUPPORTED.includes(t.slug)).map(t=>({type:t.slug,reason:'Native hierarchy/runtime requires approved schema and application changes; not published by this seeder.'}))};
}
export function functionalSummary(){const permissionIds=Object.fromEntries(PERMISSIONS.map(p=>[p.code,stableId(`functional:permission:${p.code}`)]));return {asOf:AS_OF,types:SUPPORTED.map(slug=>{const t=TEMPLATES.find(t=>t.slug===slug),plan=operationalPlan(t,{id:stableId(`type:${slug}`),categoryId:stableId(`discovery:${slug}`)},permissionIds),models={};for(const r of plan.rows)models[r.model]=(models[r.model]||0)+1;return {type:slug,program:plan.program,nativeRows:plan.rows.length,models,accounts:plan.accounts.map(a=>a.email)};})};}

import { findReadReceipts, createReadReceipts, findNotificationSource } from './repositories/notification.repository.js';
import {createHash} from 'node:crypto';
import {enrollmentScope} from '../media/portal-policy.js';
import {reviewerScope,employeeScope,verified} from '../attendance/checkin-policy.js';
import {workScope} from '../assessments/policy.js';
import {scheduleScope} from '../timetable/policy.js';
import {courseScope} from '../lms/policy.js';
import {readableNodes} from '../hierarchy/policy.js';
import {paymentState} from '../fees/policy.js';

// Deliberately bounded. Queues remain the authoritative place to see every record.
export const SOURCE_LIMIT=20, FEED_LIMIT=100;
const staffRoles=['EMPLOYEE','TEACHER','BRANCH_ADMIN','PRINCIPAL','ACCOUNTANT','RECEPTIONIST','HR_MANAGER'];
const teachingRoles=['EMPLOYEE','TEACHER'];
const nativeLearners=['STUDENT','PARENT'];
const statusText=s=>String(s||'').toLowerCase().replaceAll('_',' ');
const dateValue=v=>v instanceof Date?v.toISOString():v?String(v):'';
export function notificationKey(source,id,revision){return createHash('sha256').update(JSON.stringify([source,id,revision])).digest('hex');}
export function notificationScope(tenant){return tenant?`institute:${tenant.instituteId}`:'platform';}
export function notificationItem(source,row,{revision,time,title,body,href,attention=false}){
 return {key:notificationKey(source,row.id,revision),source,title,body,href,attention,occurredAt:dateValue(time)||null};
}
export function combineFeed(groups){
 const items=[...new Map(groups.flatMap(g=>g.items).map(i=>[i.key,i])).values()];
 items.sort((a,b)=>Number(b.attention)-Number(a.attention)||String(b.occurredAt||'').localeCompare(String(a.occurredAt||''))||a.key.localeCompare(b.key));
 return {items:items.slice(0,FEED_LIMIT),truncated:groups.some(g=>g.truncated)||items.length>FEED_LIMIT};
}
// All where clauses originate on the server. No raw title, notes, email, amount, submission or research names in the feed.
async function source(db,model,where,select,orderField,map){
 const rows=await findNotificationSource(db,model,where,select,orderField,SOURCE_LIMIT);
 return {items:rows.slice(0,SOURCE_LIMIT).map(row=>map(row)).filter(Boolean),truncated:rows.length>SOURCE_LIMIT};
}
const changed=(r,field='updatedAt')=>[r.status??r.state??'',r.version??null,dateValue(r[field])];
const byVersion={status:true,version:true,createdAt:true};
const statusVersion=(r)=>[r.status,r.version];
const staffWhere=(tenant,user)=>({employee:employeeScope(tenant,user)});
async function granted(db,tenant){
 const rows=await db.membershipRole.findMany({where:{instituteId:tenant.instituteId,membershipId:tenant.membershipId,role:{instituteId:tenant.instituteId,active:true}},select:{role:{select:{permissions:{select:{permission:{select:{code:true}}}}}}}});
 return new Set(rows.flatMap(r=>r.role.permissions.map(p=>p.permission.code)));
}
export async function buildPlatformFeed(db,user,now=new Date()){
 if(user.platformRole!=='SUPER_ADMIN')throw new Error('Platform access required');
 const cutoff=new Date(+now+30*86400000);
 return combineFeed(await Promise.all([
  source(db,'institute',{approved:true,published:false},{createdAt:true},'createdAt',r=>notificationItem('platform-publication',r,{revision:'draft',time:r.createdAt,title:'Institution publication pending',body:'An approved institution is not yet published. Review its readiness before publishing.',href:'/super-admin?view=institutions',attention:true})),
  source(db,'instituteSubscription',{status:'ACTIVE',endOn:{gte:now,lte:cutoff}},{endOn:true,createdAt:true},'createdAt',r=>notificationItem('subscription-expiry',r,{revision:dateValue(r.endOn),time:r.createdAt,title:'Subscription ending soon',body:'An active subscription ends within 30 days. Review its renewal requirements.',href:'/super-admin/subscriptions',attention:true}))
 ]));
}
export async function buildTenantFeed(db,tenant,user,now=new Date()){
 verified(tenant,user);
 const id=tenant.instituteId,base={instituteId:id},root=`/institute-admin/${id}`,portal=`/portal/${id}`,employee=`/employee/${id}`,hierarchy=`/hierarchy/${id}`;
 const role=tenant.role,admin=role==='INSTITUTE_ADMIN',staff=staffRoles.includes(role),teacher=teachingRoles.includes(role),learner=nativeLearners.includes(role);
 const permissions=staff?await granted(db,tenant):new Set(),can=(...codes)=>admin||codes.every(c=>permissions.has(c));
 const tasks=[];const add=(...args)=>tasks.push(source(db,...args));
 const recent=new Date(+now-90*86400000);
 const h=await db.institutionAcademicHierarchy.findUnique({where:{instituteId:id},select:{id:true,template:{select:{definition:true}}}});
 const specialized=h?.template?.definition?.engine==='SPECIALIZED';
 if(admin){
  // Pending queues are not age-limited, so old actionable work is not silently suppressed.
  if(!specialized)add('admissionApplication',{...base,status:{in:['PENDING','UNDER_REVIEW','ADDITIONAL_INFORMATION_REQUIRED','APPROVED']},enrollment:null},{status:true,updatedAt:true},'updatedAt',r=>notificationItem('admission-review',r,{revision:changed(r),time:r.updatedAt,title:r.status==='APPROVED'?'Approved admission awaiting enrollment':'Admission requires review',body:'Application status: '+statusText(r.status)+'. Open the admissions queue.',href:root+'/admissions',attention:true}));
  add('hierarchyApplication',{...base,OR:[{status:{in:['PENDING','UNDER_REVIEW']}},{status:'APPROVED',membership:{status:'PENDING'}}]}, {status:true,version:true,notificationUpdatedAt:true,membership:{select:{user:{select:{emailVerifiedAt:true,status:true}}}}},'notificationUpdatedAt',r=>notificationItem('specialized-admission',r,{revision:[r.status,r.version,!!r.membership?.user?.emailVerifiedAt,r.membership?.user?.status],time:r.notificationUpdatedAt,title:r.status==='APPROVED'?'Admission activation / authorization pending':'Specialized admission requires review',body:r.status==='APPROVED'?'Send activation instructions or authorize the verified learner when ready.':'Review the application and its selected academic placement.',href:hierarchy+'?view=applications',attention:true}));
  add('tenantMembership',{...base,status:'PENDING',role:{in:['STUDENT','PARENT','EMPLOYEE','TEACHER']},user:{status:'ACTIVE',emailVerifiedAt:{not:null}}},{role:true,updatedAt:true},'updatedAt',r=>notificationItem('authorization',r,{revision:[r.role,dateValue(r.updatedAt)],time:r.updatedAt,title:'Verified account awaiting authorization',body:'A '+statusText(r.role)+' account has been verified. Review access eligibility before authorizing.',href:['STUDENT','PARENT'].includes(r.role)?(specialized?hierarchy+'?view=applications':root+'/admissions'):root+'?view=employees',attention:true}));
  if(!specialized)add('feePaymentPreference',{...base,method:{not:'ONLINE'},status:'REQUESTED',charge:{enrollment:{status:'ACTIVE'}}},{status:true,version:true,updatedAt:true,charge:{select:{amountPaise:true,discountPaise:true,payments:{select:{amountPaise:true}},onlineOrder:{select:{state:true}}}}},'updatedAt',r=>!paymentState(r.charge).canCollect?null:notificationItem('fee-review',r,{revision:changed(r),time:r.updatedAt,title:'Payment method request',body:'A student or parent requested an offline fee payment. Review the request; no funds are assumed received.',href:root+'/fees',attention:true}));
  add('staffLeave',{...base,status:'PENDING'},{status:true,version:true,notificationUpdatedAt:true},'notificationUpdatedAt',r=>notificationItem('leave-review',r,{revision:statusVersion(r),time:r.notificationUpdatedAt,title:'Leave request awaiting approval',body:'Review the request in HR & payroll.',href:root+'/operations?module=leave',attention:true}));
  add('payrollRecord',{...base,status:{in:['DRAFT','APPROVED']}},byVersion,'createdAt',r=>notificationItem('payroll-review',r,{revision:statusVersion(r),time:r.createdAt,title:r.status==='DRAFT'?'Payroll awaiting approval':'Approved payroll awaiting payment',body:'Review the payroll record. Payment must be independently confirmed.',href:root+'/operations?module=payroll',attention:true}));
  add('expenseRecord',{...base,status:{in:['PENDING','APPROVED']}},byVersion,'createdAt',r=>notificationItem('expense-review',r,{revision:statusVersion(r),time:r.createdAt,title:r.status==='PENDING'?'Expense awaiting approval':'Approved expense awaiting payment',body:'Review the expense in finance and accounting.',href:root+'/operations?module=expenses',attention:true}));
  add('studentCertificate',{...base,status:'DRAFT'},byVersion,'createdAt',r=>notificationItem('certificate-review',r,{revision:statusVersion(r),time:r.createdAt,title:'Certificate draft awaiting issuance',body:'Review the certificate details before issuing.',href:root+'/operations?module=certificates',attention:true}));
  add('instituteSubscription',{...base,status:'ACTIVE',endOn:{gte:now,lte:new Date(+now+30*86400000)}},{endOn:true,createdAt:true},'createdAt',r=>notificationItem('subscription-renewal',r,{revision:dateValue(r.endOn),time:r.createdAt,title:'Subscription ending soon',body:'Contact the platform administrator to review renewal before expiry.',href:root,attention:true}));
 }
 if((admin||teacher&&can('attendance.view','attendance.approve'))&&!specialized){
  add('attendanceCheckin',{...reviewerScope(tenant,user),state:'PENDING'},{state:true,submittedAt:true},'submittedAt',r=>notificationItem('attendance-review',r,{revision:r.state,time:r.submittedAt,title:'Student check-in awaiting review',body:'An assigned student submitted an attendance request. Verify before recording attendance.',href:admin?root+'/attendance':employee+'?view=attendance-review',attention:true}));
 }
 if((admin||teacher)&&!specialized){for(const kind of ['EXAM','ASSIGNMENT']){const module=kind==='EXAM'?'examinations':'assignments';if(!can(module+'.view',module+(kind==='EXAM'?'.update':'.evaluate')))continue;
  add('academicResult',{...base,submittedAt:{not:null},score:null,work:{...workScope(tenant,user,kind),published:true,resultsPublished:false}},{submittedAt:true,updatedAt:true},'submittedAt',r=>notificationItem('grading-'+module,r,{revision:dateValue(r.submittedAt),time:r.submittedAt,title:'Submission awaiting grading',body:'Review the submitted '+(kind==='EXAM'?'examination':'assignment')+' in your academic workspace.',href:admin?root+'/'+module:employee+'?view='+module,attention:true}));
 }}
 if(staff){
  const own=staffWhere(tenant,user);
  add('staffLeave',{...base,...own,status:{in:['APPROVED','REJECTED']},notificationUpdatedAt:{gte:recent}},{status:true,version:true,notificationUpdatedAt:true},'notificationUpdatedAt',r=>notificationItem('leave-decision',r,{revision:statusVersion(r),time:r.notificationUpdatedAt,title:'Leave request '+statusText(r.status),body:'Your leave request has been reviewed. Open staff services for the decision.',href:employee+'?view=services'}));
  add('payrollRecord',{...base,...own,status:'PAID',paidAt:{gte:recent}},{status:true,version:true,paidAt:true},'paidAt',r=>notificationItem('payroll-paid',r,{revision:statusVersion(r),time:r.paidAt,title:'Salary slip available',body:'A payroll payment has been recorded. View the salary slip in staff services.',href:employee+'?view=services'}));
 }
 if(learner&&!specialized){
  const enrollment=enrollmentScope(tenant,user.id),own={...base,enrollment};
  add('studentEnrollment',{...enrollment,enrolledAt:{gte:recent}},{enrolledAt:true},'enrolledAt',r=>notificationItem('enrollment',r,{revision:'enrolled',time:r.enrolledAt,title:'Academic enrollment available',body:'Your authorized academic enrollment is available. Check academics for placement details.',href:portal+'?view=academics'}));
  add('feeCharge',{...own,createdAt:{gte:recent}},{createdAt:true},'createdAt',r=>notificationItem('fee-allocated',r,{revision:'allocated',time:r.createdAt,title:'Fee installment allocated',body:'A fee installment was added to your authorized account. Check the current balance.',href:portal+'?view=fees'}));
  add('feePayment',{...base,charge:own,receivedAt:{gte:recent}},{receivedAt:true},'receivedAt',r=>notificationItem('fee-payment',r,{revision:'recorded',time:r.receivedAt,title:'Fee payment recorded',body:'A payment has been recorded in the shared fee ledger. Check the updated receipt and balance.',href:portal+'?view=fees'}));
  add('feePaymentPreference',{...base,charge:own,status:{in:['ACKNOWLEDGED','DECLINED']},updatedAt:{gte:recent}},{status:true,version:true,updatedAt:true},'updatedAt',r=>notificationItem('fee-decision',r,{revision:changed(r),time:r.updatedAt,title:'Payment request '+statusText(r.status),body:'The institution has reviewed a payment method request. This does not itself confirm payment.',href:portal+'?view=fees'}));
  add('attendanceCheckin',{...own,state:{in:['APPROVED','REJECTED']},reviewedAt:{gte:recent}},{state:true,reviewedAt:true},'reviewedAt',r=>notificationItem('attendance-decision',r,{revision:r.state,time:r.reviewedAt,title:'Attendance request '+statusText(r.state),body:'The check-in has been reviewed. Open attendance to see the outcome.',href:portal+'?view=attendance'}));
  add('studentAttendance',{...own,status:'ABSENT',updatedAt:{gte:recent}},{status:true,version:true,updatedAt:true},'updatedAt',r=>notificationItem('attendance-absence',r,{revision:changed(r),time:r.updatedAt,title:'Absence recorded',body:'An absence is recorded in the official attendance register.',href:portal+'?view=attendance'}));
  for(const kind of ['EXAM','ASSIGNMENT']){const module=kind==='EXAM'?'examinations':'assignments';add('academicWork',{...workScope(tenant,user,kind),updatedAt:{gte:recent}},{published:true,resultsPublished:true,updatedAt:true},'updatedAt',r=>notificationItem('work-'+module,r,{revision:[r.published,r.resultsPublished,dateValue(r.updatedAt)],time:r.updatedAt,title:r.resultsPublished?'Academic results published':kind==='EXAM'?'Examination published':'Assignment published',body:'Open the academic workspace for your authorized details.',href:portal+'?view='+module}));}
  add('studentCertificate',{...own,status:'ISSUED',issuedAt:{gte:recent}},{issuedAt:true,version:true},'issuedAt',r=>notificationItem('certificate-issued',r,{revision:r.version,time:r.issuedAt,title:'Certificate available',body:'An institution certificate has been issued. Open student services.',href:portal+'?view=services'}));
  add('academicCompletionRecord',{...base,enrollment:{...enrollment,status:{in:['ACTIVE','COMPLETED']}},issuedAt:{gte:recent}},{issuedAt:true},'issuedAt',r=>notificationItem('completion-issued',r,{revision:'issued',time:r.issuedAt,title:'Academic completion record issued',body:'A completion record is available in academic history.',href:portal+'?view=history'}));
  add('libraryLoan',{...own,returnedAt:null,dueOn:{lte:new Date(+now+7*86400000)}},{dueOn:true,createdAt:true},'createdAt',r=>notificationItem('library-due',r,{revision:[dateValue(r.dueOn),+new Date(r.dueOn)<+now?'overdue':'due'],time:r.createdAt,title:+new Date(r.dueOn)<+now?'Library loan overdue':'Library return due soon',body:'Check your current loan and return date in student services.',href:portal+'?view=services',attention:true}));
  for(const [model,label] of [['transportAssignment','Transport allocation'],['hostelAllocation','Hostel allocation']])add(model,{...own,active:true,createdAt:{gte:recent}},{createdAt:true},'createdAt',r=>notificationItem(model,r,{revision:'active',time:r.createdAt,title:label+' available',body:'A new allocation is available in student services.',href:portal+'?view=services'}));
 }
 if((learner||teacher&&can('timetable.view'))&&!specialized){add('scheduledLesson',{...scheduleScope(tenant,user),updatedAt:{gte:recent},day:{gte:new Date(+now-86400000)}},{version:true,cancelled:true,updatedAt:true},'updatedAt',r=>notificationItem('timetable',r,{revision:[r.version,r.cancelled],time:r.updatedAt,title:r.cancelled?'Scheduled lesson cancelled':'Timetable updated',body:'Check the latest schedule for your assigned academic group.',href:(learner?portal:employee)+'?view=timetable'}));}
 if(role==='STUDENT'&&!specialized)add('learningMaterial',{...base,published:true,active:true,updatedAt:{gte:recent},module:{instituteId:id,active:true,course:courseScope(tenant,user.id)}},{updatedAt:true},'updatedAt',r=>notificationItem('learning-content',r,{revision:dateValue(r.updatedAt),time:r.updatedAt,title:'Learning material published',body:'New or updated content is available in an enrolled course.',href:`/learning/${id}`}));
 const audience=staff?'STAFF':role==='STUDENT'?'STUDENTS':role==='PARENT'?'PARENTS':null;
 if(audience)add('instituteNotice',{...base,status:'PUBLISHED',audience:{in:['ALL',audience]},publishedAt:{gte:recent}},{publishedAt:true,version:true},'publishedAt',r=>notificationItem('notice',r,{revision:r.version,time:r.publishedAt,title:'Institution announcement',body:'A notice for your portal audience has been published.',href:(staff?employee:portal)+'?view=services'}));
 if(specialized&&['STUDENT','EMPLOYEE','TEACHER'].includes(role)){
  const assignments=await db.hierarchyMembership.findMany({where:{...base,membershipId:tenant.membershipId,active:true,role:role==='STUDENT'?'LEARNER':'INSTRUCTOR'},select:{id:true,nodeId:true,notificationUpdatedAt:true},orderBy:[{notificationUpdatedAt:'desc'},{id:'desc'}]});
  const nodes=await db.academicHierarchyNode.findMany({where:{...base,hierarchyId:h.id},select:{id:true,parentId:true,active:true,kind:true}});
  const visible=readableNodes(nodes,assignments.map(a=>a.nodeId),{publicOnly:true});
  const assigned=assignments.filter(a=>visible.some(n=>n.id===a.nodeId));
  // These timestamps are maintained by Prisma for future writes.
  tasks.push(Promise.resolve({items:assigned.slice(0,SOURCE_LIMIT).map(a=>notificationItem('hierarchy-assignment',a,{revision:dateValue(a.notificationUpdatedAt),time:a.notificationUpdatedAt,title:'Academic group assigned',body:'An authorized group is available in your academic workspace.',href:hierarchy})),truncated:assigned.length>SOURCE_LIMIT}));
  if(visible.length)add('hierarchyActivity',{...base,published:true,nodeId:{in:visible.map(n=>n.id)}},{version:true,notificationUpdatedAt:true},'notificationUpdatedAt',r=>notificationItem('hierarchy-activity',r,{revision:r.version,time:r.notificationUpdatedAt,title:'Learning activity available',body:'A published activity or session is available in your assigned academic group.',href:hierarchy+'?view=activities'}));
 }
 return combineFeed(await Promise.all(tasks));
}
export async function attachReadState(db,userId,scope,feed){
 const reads=await findReadReceipts(db,userId,scope,feed.items.map(i=>i.key));
 const seen=new Map(reads.map(r=>[r.key,r.readAt]));const items=feed.items.map(i=>({...i,read:seen.has(i.key),readAt:seen.get(i.key)||null}));
 return {...feed,items,unread:items.filter(i=>!i.read).length,attention:items.filter(i=>i.attention).length};
}
export async function markVisibleRead(db,userId,scope,feed,keys){
 const visible=new Set(feed.items.map(i=>i.key));const allowed=[...new Set(keys)].filter(k=>visible.has(k));
 await createReadReceipts(db,userId,scope,allowed);
 return allowed.length;
}

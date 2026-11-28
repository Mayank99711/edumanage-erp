import {HttpError} from '../../shared/errors.js';
import {parseDay} from './policy.js';
const denied=()=>new HttpError(403,'FORBIDDEN','Attendance access denied');
export const conflict=message=>new HttpError(409,'ATTENDANCE_CONFLICT',message);
export function verified(tenant,user){if(!tenant?.instituteId||!tenant.membershipId||!user?.id||user.status!=='ACTIVE'||(tenant.role!=='INSTITUTE_ADMIN'&&!user.emailVerifiedAt))throw denied();}
// India-local daily register; server clock controls the self check-in date.
export function instituteDay(now=new Date()){return new Date(+now+330*60000).toISOString().slice(0,10);}
export function eligible(tenant,day){const end=new Date(+day+86400000-1);return {instituteId:tenant.instituteId,status:'ACTIVE',enrolledAt:{lte:end},session:{active:true,closed:false,startDate:{lte:end},endDate:{gte:day}},OR:[{section:{active:true,academicClass:{active:true}}},{batch:{active:true,startDate:{lte:end},endDate:{gte:day},course:{active:true}}},{collegeSemester:{instituteId:tenant.instituteId,startOn:{lte:end},endOn:{gte:day}}}]};}
export function selfScope(tenant,user,day){verified(tenant,user);if(tenant.role!=='STUDENT')throw denied();return {...eligible(tenant,day),student:{userId:user.id}};}
export function employeeScope(tenant,user){return {instituteId:tenant.instituteId,membershipId:tenant.membershipId,active:true,membership:{userId:user.id,status:'ACTIVE'},OR:[{branchId:null},{branch:{active:true}}]};}
export function reviewerScope(tenant,user){verified(tenant,user);const base={instituteId:tenant.instituteId};if(tenant.role==='INSTITUTE_ADMIN')return base;if(!['EMPLOYEE','TEACHER'].includes(tenant.role))throw denied();const assignment={instituteId:tenant.instituteId,employee:employeeScope(tenant,user)};return {...base,enrollment:{instituteId:tenant.instituteId,status:'ACTIVE',OR:[{section:{active:true,attendanceReviewers:{some:assignment}}},{batch:{active:true,attendanceReviewers:{some:assignment}}},{collegeSemester:{instituteId:tenant.instituteId,attendanceReviewers:{some:assignment}}}]}};}
const missing=()=>new HttpError(404,'NOT_FOUND','Eligible attendance request or enrollment not found');
export async function submitCheckin(tx,tenant,user,enrollmentId,requestId,now=new Date()){
 const day=parseDay(instituteDay(now));const instituteId=tenant.instituteId;
 const enrollment=await tx.studentEnrollment.findFirst({where:{...selfScope(tenant,user,day),id:enrollmentId},select:{id:true}});if(!enrollment)throw missing();
 const where={instituteId,enrollmentId,day};
 if(await tx.studentAttendance.findFirst({where,select:{id:true}}))throw conflict('Attendance is already recorded for today.');
 const previous=await tx.attendanceCheckin.findFirst({where});if(previous)return previous;
 const record=await tx.attendanceCheckin.create({data:{...where,submittedAt:now}});
 await tx.auditLog.create({data:{actorId:user.id,instituteId,action:'ATTENDANCE_CHECKIN_SUBMITTED',entityType:'AttendanceCheckin',entityId:record.id,requestId,metadata:{enrollmentId,day:instituteDay(now)}}});return record;
}
export async function reviewCheckin(tx,tenant,user,id,input,requestId,now=new Date()){
 const scope=reviewerScope(tenant,user),instituteId=tenant.instituteId;
 if(!['APPROVE','REJECT'].includes(input.decision)||typeof input.remarks!=='string'||input.remarks.trim().length<3||input.remarks.length>500||input.decision==='APPROVE'&&!['PRESENT','LATE'].includes(input.status))throw new HttpError(400,'VALIDATION_ERROR','Enter a valid decision, attendance status and review reason.');
 const record=await tx.attendanceCheckin.findFirst({where:{...scope,id}});if(!record)throw missing();if(record.state!=='PENDING')throw conflict('This request was already reviewed.');
 const where={instituteId,enrollmentId:record.enrollmentId,day:record.day};
 if(input.decision==='APPROVE'){
  const enrollment=await tx.studentEnrollment.findFirst({where:{...eligible(tenant,record.day),id:record.enrollmentId},select:{id:true}});if(!enrollment)throw conflict('Enrollment is no longer eligible. Reject the request or contact the administrator.');
  if(await tx.studentAttendance.findFirst({where,select:{id:true}}))throw conflict('An official mark already exists. Resolve through the daily register; do not overwrite it.');
  await tx.studentAttendance.create({data:{...where,status:input.status,remarks:input.remarks}});
 }
 const state=input.decision==='APPROVE'?'APPROVED':'REJECTED';
 const updated=await tx.attendanceCheckin.updateMany({where:{id,instituteId,state:'PENDING'},data:{state,reviewedBy:user.id,reviewedAt:now,reviewRemarks:input.remarks}});if(updated.count!==1)throw conflict('Request was already reviewed.');
 await tx.auditLog.create({data:{actorId:user.id,instituteId,action:state==='APPROVED'?'ATTENDANCE_CHECKIN_APPROVED':'ATTENDANCE_CHECKIN_REJECTED',entityType:'AttendanceCheckin',entityId:id,requestId,metadata:{enrollmentId:record.enrollmentId,day:record.day.toISOString().slice(0,10),status:state==='APPROVED'?input.status:null,remarks:input.remarks}}});return {id,state};
}

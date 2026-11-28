import { HttpError } from '../../shared/errors.js';
import { enrollmentScope } from '../media/portal-policy.js';
export const statuses=['PRESENT','ABSENT','LATE','EXCUSED'];
const invalid=message=>new HttpError(400,'VALIDATION_ERROR',message);
export function parseDay(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw invalid('Use a valid date (YYYY-MM-DD)');
 const date=new Date(`${value}T00:00:00.000Z`);
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==value||value<'1900-01-01')throw invalid('Use a valid calendar date');
 return date;
}
export function markDay(value,now=new Date()){
 const day=parseDay(value);
 if(value>new Date(+now+330*60000).toISOString().slice(0,10))throw invalid('Attendance cannot be marked for a future day');
 return day;
}
export function rosterScope(tenant,kind,day,filters={}){
 if(!tenant?.instituteId||tenant.role!=='INSTITUTE_ADMIN')throw new HttpError(403,'FORBIDDEN','Institute administrator required');
 const base={instituteId:tenant.instituteId};const end=new Date(+day+86400000-1);
 if(kind==='students')return {...base,...(filters.sectionId?{sectionId:filters.sectionId}:filters.groupType==='section'?{sectionId:{not:null}}:{}),...(filters.batchId?{batchId:filters.batchId}:filters.groupType==='batch'?{batchId:{not:null}}:{}),...(filters.collegeSemesterId?{collegeSemesterId:filters.collegeSemesterId}:filters.groupType==='semester'?{collegeSemesterId:{not:null}}:{}),...(filters.sessionId?{sessionId:filters.sessionId}:{}),OR:[{status:'ACTIVE',enrolledAt:{lte:end},session:{startDate:{lte:end},endDate:{gte:day}},AND:[{OR:[{batchId:null},{batch:{startDate:{lte:end},endDate:{gte:day}}}]},{OR:[{collegeSemesterId:null},{collegeSemester:{startOn:{lte:end},endOn:{gte:day}}}]}]},{attendance:{some:{day}}}]};
 if(kind==='employees')return {...base,...(filters.branchId?{branchId:filters.branchId}:{}),OR:[{active:true,joiningDate:{lte:end},AND:[{OR:[{branchId:null},{branch:{active:true}}]}]},{attendance:{some:{day}}}]};
 throw invalid('Invalid roster type');
}
export function historyScope(tenant,user,kind){
 if(!tenant?.instituteId||!user?.id||user.status!=='ACTIVE'||!user.emailVerifiedAt)throw new HttpError(403,'FORBIDDEN','Verified active account required');
 if(kind==='students'&&['STUDENT','PARENT'].includes(tenant.role))return {instituteId:tenant.instituteId,enrollment:enrollmentScope(tenant,user.id)};
 if(kind==='employees'&&tenant.role==='EMPLOYEE'&&tenant.membershipId)return {instituteId:tenant.instituteId,employee:{instituteId:tenant.instituteId,membershipId:tenant.membershipId,active:true,membership:{userId:user.id,status:'ACTIVE'},OR:[{branchId:null},{branch:{active:true}}]}};
 throw new HttpError(403,'FORBIDDEN','Attendance access denied');
}
export function checkRevision(existing,version,remarks){
 if((existing?.version??0)!==version)throw new HttpError(409,'ATTENDANCE_CONFLICT','Attendance changed. Refresh before saving.');
 if(existing&&(!remarks||remarks.trim().length<3))throw invalid('Enter a correction reason (at least 3 characters)');
}
export function attendanceSummary(counts){
 const result=Object.fromEntries(statuses.map(status=>[status,0]));
 for(const row of counts)if(statuses.includes(row.status))result[row.status]=row._count._all;
 const total=Object.values(result).reduce((a,b)=>a+b,0);const assessed=total-result.EXCUSED;
 return {...result,total,rate:assessed?Math.round((result.PRESENT+result.LATE)*1000/assessed)/10:null};
}

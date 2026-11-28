import { enrollmentScope } from '../media/portal-policy.js';
import { HttpError } from '../../shared/errors.js';
export function completedEnrollmentScope(tenant,userId){return {...enrollmentScope(tenant,userId),status:'COMPLETED'};}
// Never replace the self/guardian predicate with a client-supplied child id.
export function academicHistoryScope(tenant,userId,status,studentId){
  if(!['ACTIVE','COMPLETED'].includes(status))throw new HttpError(400,'VALIDATION_ERROR','Invalid enrollment status');
  return {...enrollmentScope(tenant,userId),status,...(studentId?{studentId}:{})};
}
export function academicStudentsScope(tenant,userId){
  return {enrollments:{some:{...enrollmentScope(tenant,userId),status:{in:['ACTIVE','COMPLETED']}}}};
}

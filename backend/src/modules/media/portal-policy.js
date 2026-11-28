import { HttpError } from '../../shared/errors.js';
import { courseScope } from '../lms/policy.js';
const denied=()=>new HttpError(403,'MEDIA_ACCESS_DENIED','Image access denied');
const missing=()=>new HttpError(404,'MEDIA_NOT_FOUND','Record or image not available');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function enrollmentScope(tenant,userId){
  if(!tenant?.instituteId||!userId)throw denied();
  const base={instituteId:tenant.instituteId,status:'ACTIVE'};
  if(tenant.role==='STUDENT')return {...base,student:{userId}};
  if(tenant.role==='PARENT')return {...base,guardians:{some:{instituteId:tenant.instituteId,active:true,guardian:{userId}}}};
  throw denied();
}
export function portalMediaScope(tenant,user,kind,recordId){
  if(!tenant?.instituteId||!user?.id||user.status!=='ACTIVE'||!user.emailVerifiedAt||!['STUDENT','PARENT','EMPLOYEE','TEACHER'].includes(tenant.role))throw denied();
  const instituteId=tenant.instituteId;
  if(!uuid.test(recordId)||!uuid.test(instituteId))throw missing();
  const staff=['EMPLOYEE','TEACHER'].includes(tenant.role);
  if(kind==='institute'&&recordId===instituteId)return {model:'institute',where:{id:instituteId}};
  if(kind==='student'&&!staff)return {model:'studentEnrollment',where:{...enrollmentScope(tenant,user.id),id:recordId}};
  if(kind==='employee'&&staff&&tenant.membershipId)return {model:'employee',where:{id:recordId,instituteId,membershipId:tenant.membershipId,active:true,membership:{userId:user.id,status:'ACTIVE'},OR:[{branchId:null},{branch:{active:true}}]}};
  if(kind==='course'&&tenant.role!=='PARENT')return {model:'academicCourse',where:{...courseScope(tenant,user.id),id:recordId},permission:staff?'lms.view':null};
  throw missing();
}

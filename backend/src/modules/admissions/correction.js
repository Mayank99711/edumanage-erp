import {guardianContact} from './guardian-contact.js';
import {HttpError} from '../../shared/errors.js';
import {parseDay} from '../attendance/policy.js';
const fail=(s,c,m)=>new HttpError(s,c,m);
export const correctionStatuses=['PENDING','UNDER_REVIEW','ADDITIONAL_INFORMATION_REQUIRED'];
export async function correctApplication(tx,tenant,user,id,input,requestId,now=new Date()){
 if(tenant.role!=='INSTITUTE_ADMIN')throw fail(403,'FORBIDDEN','Institute administrator required');
 const where={id,instituteId:tenant.instituteId};
 const current=await tx.admissionApplication.findFirst({where});
 if(!current)throw fail(404,'NOT_FOUND','Application not found');
 if(!correctionStatuses.includes(current.status))throw fail(409,'APPLICATION_LOCKED','Only applications awaiting approval can be corrected');
 if(current.updatedAt.toISOString()!==input.version)throw fail(409,'CONCURRENT_UPDATE','Application changed. Reopen before editing.');
 const dob=parseDay(input.dateOfBirth);if(input.dateOfBirth>=now.toISOString().slice(0,10))throw fail(400,'VALIDATION_ERROR','Date of birth must be in the past');
 const data={...guardianContact(input,{preserveMissing:true}),applicantName:input.applicantName,phone:input.phone,dateOfBirth:dob,address:input.address,previousSchool:input.previousSchool||null};
 const fields=Object.keys(data).filter(k=>k==='dateOfBirth'?+data[k]!==+current[k]:data[k]!==current[k]);
 if(!fields.length)return current;
 const result=await tx.admissionApplication.updateMany({where:{...where,status:current.status,updatedAt:current.updatedAt},data});
 if(result.count!==1)throw fail(409,'CONCURRENT_UPDATE','Application changed. Reopen before editing.');
 await tx.admissionStatusHistory.create({data:{applicationId:id,instituteId:tenant.instituteId,previousStatus:current.status,newStatus:current.status,remarks:input.remarks,changedBy:user.id}});
 await tx.auditLog.create({data:{actorId:user.id,instituteId:tenant.instituteId,action:'ADMISSION_DETAILS_CORRECTED',entityType:'AdmissionApplication',entityId:id,requestId,metadata:{fields}}});
 return tx.admissionApplication.findFirst({where});
}

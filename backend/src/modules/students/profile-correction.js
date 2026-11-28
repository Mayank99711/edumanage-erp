import {HttpError} from '../../shared/errors.js';
const fail=(s,c,m)=>new HttpError(s,c,m);
// Profiles are global identities. Never let one tenant edit a profile shared with another institution.
export async function correctStudentContact(tx,tenant,user,id,input,requestId){
 if(tenant.role!=='INSTITUTE_ADMIN')throw fail(403,'FORBIDDEN','Institute administrator required');
 const enrollment=await tx.studentEnrollment.findFirst({where:{id,instituteId:tenant.instituteId,status:'ACTIVE'},select:{studentId:true,student:{select:{id:true,phone:true,address:true,updatedAt:true}}}});
 if(!enrollment)throw fail(404,'NOT_FOUND','Active student enrollment not found');
 const current=enrollment.student;
 if(await tx.studentEnrollment.count({where:{studentId:current.id,instituteId:{not:tenant.instituteId}}}))throw fail(409,'SHARED_PROFILE','This student profile is shared across institutions. Contact platform support for identity correction.');
 if(current.updatedAt.toISOString()!==input.version)throw fail(409,'CONCURRENT_UPDATE','Profile changed. Reopen before editing.');
 const data={phone:input.phone,address:input.address};
 const fields=Object.keys(data).filter(k=>data[k]!==current[k]);if(!fields.length)return;
 const result=await tx.studentProfile.updateMany({where:{id:current.id,updatedAt:current.updatedAt},data});
 if(result.count!==1)throw fail(409,'CONCURRENT_UPDATE','Profile changed. Reopen before editing.');
 await tx.auditLog.create({data:{actorId:user.id,instituteId:tenant.instituteId,action:'STUDENT_CONTACT_CORRECTED',entityType:'StudentProfile',entityId:current.id,requestId,metadata:{fields,enrollmentId:id}}});
}

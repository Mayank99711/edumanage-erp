import {HttpError} from '../../shared/errors.js';
export function reviewerGroup(kind,instituteId,id){
 const base={instituteId,...(id?{id}:{})};
 switch(kind){
 case 'section':return {model:'academicSection',field:'sectionId',where:{...base,active:true}};
 case 'batch':return {model:'courseBatch',field:'batchId',where:{...base,active:true}};
 case 'semester':return {model:'collegeSemester',field:'collegeSemesterId',where:{...base,session:{active:true,closed:false}}};
 default:throw new HttpError(400,'VALIDATION_ERROR','Invalid attendance group');
 }
}
export function validateRosterFilters(kind,q){
 const fields={sectionId:'section',batchId:'batch',collegeSemesterId:'semester'};
 const selected=Object.entries(fields).filter(([key])=>q[key]);
 if((kind==='students'&&(q.branchId||selected.length>1||(q.groupType&&selected.some(([,type])=>type!==q.groupType))))||(kind==='employees'&&(selected.length||q.sessionId||q.groupType)))throw new HttpError(400,'VALIDATION_ERROR','Invalid filters for roster');
}

import {HttpError} from '../../shared/errors.js';
import {feeScope,totals,paymentState} from './policy.js';
export const METHODS=['ONLINE','CASH','UPI','CHEQUE','BANK_TRANSFER'];
export const preferenceSelect={method:true,status:true,requesterRole:true,reviewNote:true,version:true,updatedAt:true};
const fail=(status,code,message)=>{throw new HttpError(status,code,message)};
function audit(tx,tenant,user,requestId,action,row,metadata){return tx.auditLog.create({data:{instituteId:tenant.instituteId,actorId:user.id,action,entityType:'FeePaymentPreference',entityId:row.id,requestId,metadata:{chargeId:row.chargeId,...metadata}}});}
async function payable(tx,where){const charge=await tx.feeCharge.findFirst({where,include:{payments:true,paymentPreference:true,onlineOrder:true}});if(!charge)fail(404,'NOT_FOUND','Fee installment not found');if(totals(charge).balancePaise<=0)fail(409,'FEE_CONFLICT','This installment is already settled');return charge;}
export async function selectPreference(tx,tenant,user,id,input,requestId){
 const where=feeScope(tenant,user);if(!['STUDENT','PARENT'].includes(tenant.role))fail(403,'FORBIDDEN','Only the student or linked parent can choose a payment method');
 if(!METHODS.includes(input.method)||!Number.isInteger(input.version)||input.version<0)fail(400,'VALIDATION_ERROR','Invalid payment selection');
 const charge=await payable(tx,{...where,id});const old=charge.paymentPreference;
 if((old?.version||0)!==input.version)fail(409,'FEE_CONFLICT','Payment preference changed. Refresh and try again.');
 if(charge.onlineOrder&&['CREATING','OPEN'].includes(charge.onlineOrder.state))fail(409,'PAYMENT_CONFLICT','Online payment pending. Check payment status before changing your method.');
 if(old?.method===input.method&&old.status!=='DECLINED')return old;
 if(!paymentState(charge).canChangeMethod)fail(409,'PAYMENT_CONFLICT','Payment method is unavailable for this installment. Refresh your fees and check payment status.');
 const data={method:input.method,status:input.method==='ONLINE'?'READY_FOR_PAYMENT':'REQUESTED',requestedBy:user.id,requesterRole:tenant.role,reviewedBy:null,reviewNote:null};
 const row=old?await tx.feePaymentPreference.update({where:{id:old.id},data:{...data,version:{increment:1}}}):await tx.feePaymentPreference.create({data:{...data,instituteId:tenant.instituteId,chargeId:id}});
 await audit(tx,tenant,user,requestId,'FEE_PAYMENT_METHOD_SELECTED',row,{previousMethod:old?.method||null,method:row.method,version:row.version});return row;
}
export async function reviewPreference(tx,tenant,user,id,input,requestId){
 const where=feeScope(tenant,user);if(tenant.role!=='INSTITUTE_ADMIN')fail(403,'FORBIDDEN','Only institute accounts administrators can review payment requests');
 if(!['ACKNOWLEDGED','DECLINED'].includes(input.status)||!Number.isInteger(input.version)||input.version<1||typeof input.note!=='string'||input.note.length>300||(input.status==='DECLINED'&&input.note.trim().length<3))fail(400,'VALIDATION_ERROR','Select a decision and provide a reason if declining');
 const charge=await payable(tx,{...where,id});const old=charge.paymentPreference;
 if(old?.method==='ONLINE')fail(409,'PAYMENT_CONFLICT','Online checkout does not require accounts acknowledgement');
 if(!old||old.version!==input.version||!(old.status==='REQUESTED'||old.status==='ACKNOWLEDGED'&&input.status==='DECLINED'))fail(409,'FEE_CONFLICT','Request changed or has already been reviewed. Refresh.');
 if(input.status==='DECLINED'&&charge.onlineOrder&&['CREATING','OPEN'].includes(charge.onlineOrder.state))fail(409,'PAYMENT_CONFLICT','An online order is pending. Reconcile it first.');
 const row=await tx.feePaymentPreference.update({where:{id:old.id},data:{status:input.status,reviewedBy:user.id,reviewNote:input.note.trim()||null,version:{increment:1}}});
 await audit(tx,tenant,user,requestId,'FEE_PAYMENT_METHOD_REVIEWED',row,{method:row.method,status:row.status,version:row.version});return row;
}
export async function requireOnlinePreference(tx,tenant,id){const pref=await tx.feePaymentPreference.findFirst({where:{instituteId:tenant.instituteId,chargeId:id}});if(!pref||pref.method!=='ONLINE'||pref.status==='DECLINED')fail(409,'PAYMENT_METHOD_REQUIRED','Select online payment before starting checkout.');}
export function publicPreference(row){return Object.fromEntries(Object.keys(preferenceSelect).map(k=>[k,row[k]]));}

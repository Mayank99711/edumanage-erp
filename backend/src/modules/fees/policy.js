import {randomUUID} from 'node:crypto';
import {HttpError} from '../../shared/errors.js';
import {verified} from '../attendance/checkin-policy.js';
import {enrollmentScope} from '../media/portal-policy.js';
const invalid=m=>new HttpError(400,'VALIDATION_ERROR',m);
const conflict=m=>new HttpError(409,'FEE_CONFLICT',m);
export function feeScope(tenant,user){verified(tenant,user);const base={instituteId:tenant.instituteId};if(tenant.role==='INSTITUTE_ADMIN')return base;if(['STUDENT','PARENT'].includes(tenant.role))return {...base,enrollment:enrollmentScope(tenant,user.id)};throw new HttpError(403,'FORBIDDEN','Fee access denied');}
export function money(value,allowZero=false){if(!Number.isInteger(value)||value<(allowZero?0:1)||value>1000000000)throw invalid('Enter a valid amount in paise');return value;}
export function totals(charge){const net=money(charge.amountPaise)-money(charge.discountPaise,true),paid=charge.payments.reduce((sum,p)=>sum+money(p.amountPaise),0);if(net<0||paid>net)throw conflict('Fee balance is inconsistent');return {netPaise:net,paidPaise:paid,balancePaise:net-paid};}
// One ledger-derived status for every authorized portal. Preferences never count as money.
export function paymentState(charge){
 const {netPaise,paidPaise,balancePaise}=totals(charge);
 const pending=['CREATING','OPEN'].includes(charge.onlineOrder?.state);
 const offlineRequested=!!charge.paymentPreference&&charge.paymentPreference.method!=='ONLINE'&&['REQUESTED','ACKNOWLEDGED'].includes(charge.paymentPreference.status);
 const settled=balancePaise===0;
 return {paymentStatus:settled?(netPaise===0?'WAIVED':'PAID'):pending?'PROCESSING':paidPaise>0?'PARTIALLY_PAID':offlineRequested?'AWAITING_CONFIRMATION':'UNPAID',
   canChangeMethod:!settled&&!pending,canCollect:!settled&&!pending,
   methodLockReason:settled?'SETTLED':pending?'ONLINE_PENDING':null};
}
export function installments(total,discount,count){money(total);money(discount,true);if(discount>total||!Number.isInteger(count)||count<1||count>36||count>total)throw invalid('Invalid discount or installment count');const split=n=>Array.from({length:count},(_,i)=>Math.floor(n/count)+(i<n%count?1:0));const a=split(total),d=split(discount);return a.map((amountPaise,i)=>({installment:i+1,amountPaise,discountPaise:d[i]}));}
export async function recordPayment(tx,tenant,user,chargeId,input,requestId){verified(tenant,user);if(tenant.role!=='INSTITUTE_ADMIN')throw new HttpError(403,'FORBIDDEN','Collection access denied');const instituteId=tenant.instituteId;money(input.amountPaise);if(!['CASH','UPI','BANK_TRANSFER','CARD','CHEQUE'].includes(input.method)||input.method!=='CASH'&&!input.reference?.trim())throw invalid('Non-cash payments require a verified transaction reference');const reference=input.reference?.trim()||null;const previous=await tx.feePayment.findFirst({where:{instituteId,requestKey:input.requestKey}});if(previous){if(previous.chargeId!==chargeId||previous.amountPaise!==input.amountPaise||previous.method!==input.method||previous.reference!==reference)throw conflict('Payment request key was already used for different details');return previous;}const charge=await tx.feeCharge.findFirst({where:{instituteId,id:chargeId},include:{payments:true}});if(!charge)throw new HttpError(404,'NOT_FOUND','Fee charge not found');if(input.amountPaise>totals(charge).balancePaise)throw conflict('Payment exceeds outstanding balance');const result=await tx.feePayment.create({data:{instituteId,chargeId,amountPaise:input.amountPaise,method:input.method,reference,requestKey:input.requestKey,receiptNo:'RCT-'+randomUUID().toUpperCase()}});await tx.auditLog.create({data:{instituteId,actorId:user.id,action:'FEE_PAYMENT_RECORDED',entityType:'FeePayment',entityId:result.id,requestId,metadata:{chargeId,amountPaise:result.amountPaise,method:result.method,receiptNo:result.receiptNo}}});return result;}

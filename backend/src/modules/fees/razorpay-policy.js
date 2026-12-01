import {createHmac,timingSafeEqual,randomUUID} from 'node:crypto';
import {HttpError} from '../../shared/errors.js';
import {feeScope,totals} from './policy.js';
const fail=(status,code,message)=>new HttpError(status,code,message);
// The test ledger is deliberately isolated from real fee collections.
// These are deterministic synthetic fixture IDs, never arbitrary institution IDs.
export const NATIVE_TEST_FIXTURES=Object.freeze({
  'pre-school':'730ca590-c8d6-53a1-b43d-39d577a38c79',
  school:'472e43b5-6497-5fa7-a27f-6a1dab177dc2',
  'coaching-centre':'fc9189c4-c432-55f3-b01d-3ca26ed82978',
  college:'0e50fe57-761d-56f5-8d04-c0a0aa35a387',
  university:'39fc90e1-bd0e-5a89-ad5a-0a43eb7d4b35'
});
export const NATIVE_TEST_DATABASE='education_erp_rzp_verify_local_01';
export function enabledTestInstitutes(c){return c?.instituteIds??(c?.instituteId?[c.instituteId]:[]);}
export function isTestInstituteEnabled(c,id){return !!c&&typeof id==='string'&&!!id&&(c.allSynthetic===true||enabledTestInstitutes(c).includes(id));}

export function configurationState(env=process.env){
  if(env.RAZORPAY_ENABLED!=='true')return {reason:'DISABLED'};
  if(env.NODE_ENV==='production')return {reason:'PRODUCTION_DISABLED'};
  const key=env.RAZORPAY_KEY_ID?.trim(),secret=env.RAZORPAY_KEY_SECRET?.trim(),instituteId=env.RAZORPAY_TEST_INSTITUTE_ID?.trim();
  if(!key?.startsWith('rzp_test_')||!secret||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(instituteId||''))return {reason:'TEST_CONFIG_REQUIRED'};
  try{const u=new URL(env.DATABASE_URL);if(!['localhost','127.0.0.1'].includes(u.hostname)||!['postgres:','postgresql:'].includes(u.protocol)||!/^\/education_erp_rzp_verify_[a-z0-9_]+$/.test(u.pathname))return {reason:'TEST_DATABASE_REQUIRED'};}catch{return {reason:'TEST_DATABASE_REQUIRED'};}
  const scope=env.RAZORPAY_TEST_SCOPE||'SINGLE';
  if(!['SINGLE','NATIVE_FIXTURES','ALL_SYNTHETIC'].includes(scope))return {reason:'TEST_CONFIG_REQUIRED'};
  const configuration={key,secret,instituteId,webhookSecret:env.RAZORPAY_WEBHOOK_SECRET?.trim()};
  if(scope!=='SINGLE'){
    if(env.NODE_ENV!=='test'||env.ERP_ALLOW_TEST_DATABASE!=='YES'||env.RAZORPAY_SYNTHETIC_ONLY!=='YES'||instituteId!==NATIVE_TEST_FIXTURES.school)return {reason:'TEST_CONFIG_REQUIRED'};
    const u=new URL(env.DATABASE_URL);
    if(u.pathname!=='/'+NATIVE_TEST_DATABASE||u.hash||[...u.searchParams].some(([k,v])=>k!=='schema'||v!=='public'))return {reason:'TEST_DATABASE_REQUIRED'};
    configuration.instituteIds=Object.values(NATIVE_TEST_FIXTURES);
    // In this explicitly isolated, synthetic-only database, new test tenants can
    // also exercise fee checkout. No live or normal ERP database is permitted.
    if(scope==='ALL_SYNTHETIC'){configuration.allSynthetic=true;configuration.webhookSecret=undefined;}
  }
  return {reason:'READY',configuration};
}
export function config(env=process.env){return configurationState(env).configuration||null;}
export function paymentAvailability(tenant,user,env=process.env){
  feeScope(tenant,user);
  const {reason,configuration}=configurationState(env);
  const state=configuration&&!isTestInstituteEnabled(configuration,tenant.instituteId)?'INSTITUTE_NOT_ENABLED':reason;
  return {enabled:state==='READY',testMode:true,reason:state};
}
export function signature(secret,message,hex){return typeof hex==='string'&&/^[0-9a-f]{64}$/i.test(hex)&&timingSafeEqual(createHmac('sha256',secret).update(message).digest(),Buffer.from(hex,'hex'));}
export function captured(order,p){return /^order_[A-Za-z0-9]+$/.test(order?.gatewayOrderId||'')&&p?.order_id===order.gatewayOrderId&&/^pay_[A-Za-z0-9]+$/.test(p.id||'')&&p.amount===order.amountPaise&&p.currency==='INR'&&p.status==='captured'&&p.captured===true&&p.amount_refunded===0;}
export function onlineScope(tenant,user,c){if(!isTestInstituteEnabled(c,tenant?.instituteId))throw fail(503,'ONLINE_DISABLED','Online test payments are not enabled for this institution');return feeScope(tenant,user);}
export async function gateway(c,path,body){let r;try{r=await fetch('https://api.razorpay.com/v1'+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(c.key+':'+c.secret).toString('base64'),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});}catch{throw fail(502,'GATEWAY_UNAVAILABLE','Payment gateway response uncertain. Check payment status before retrying.');}if(!r.ok)throw fail(502,'GATEWAY_ERROR','Payment gateway request failed. Contact the administrator if it persists.');return r.json();}
export async function reserve(tx,tenant,user,c,chargeId){const where=onlineScope(tenant,user,c);if(!['STUDENT','PARENT'].includes(tenant.role))throw fail(403,'FORBIDDEN','Only the student or linked parent may initiate checkout');const charge=await tx.feeCharge.findFirst({where:{...where,id:chargeId},include:{payments:true}});if(!charge)throw fail(404,'NOT_FOUND','Fee installment not found');const balance=totals(charge).balancePaise;if(balance<100)throw fail(409,'FEE_CONFLICT','Online payment requires an outstanding balance of at least INR 1');const previous=await tx.feeOnlineOrder.findFirst({where:{instituteId:tenant.instituteId,chargeId}});if(previous){if(previous.amountPaise!==balance||previous.state==='RECORDED')throw fail(409,'PAYMENT_CONFLICT','Existing payment order requires reconciliation.');return {order:previous,fresh:false};}const order=await tx.feeOnlineOrder.create({data:{instituteId:tenant.instituteId,chargeId,actorId:user.id,amountPaise:balance,state:'CREATING',receipt:'edu_'+randomUUID().replaceAll('-','')}});return {order,fresh:true};}
export async function settle(tx,order,p,requestId){if(!captured(order,p))throw fail(409,'PAYMENT_PENDING','Matching captured payment has not been confirmed');const current=await tx.feeOnlineOrder.findFirst({where:{id:order.id,instituteId:order.instituteId}});if(!current||current.gatewayOrderId!==order.gatewayOrderId)throw fail(409,'PAYMENT_CONFLICT','Payment order changed');if(current.state==='RECORDED'){if(current.gatewayPaymentId!==p.id)throw fail(409,'PAYMENT_CONFLICT','Different payment already recorded');return {state:'RECORDED'};}if(current.state!=='OPEN')throw fail(409,'PAYMENT_CONFLICT','Payment requires administrator reconciliation');const charge=await tx.feeCharge.findFirst({where:{id:current.chargeId,instituteId:current.instituteId},include:{payments:true}});if(!charge||totals(charge).balancePaise!==current.amountPaise)throw fail(409,'PAYMENT_CONFLICT','Balance changed; contact administrator to reconcile');const payment=await tx.feePayment.create({data:{instituteId:current.instituteId,chargeId:current.chargeId,receiptNo:'TEST-RCT-'+randomUUID().toUpperCase(),requestKey:'razorpay:'+p.id,amountPaise:p.amount,method:'RAZORPAY_TEST',reference:p.id}});await tx.feeOnlineOrder.update({where:{id:current.id},data:{state:'RECORDED',gatewayPaymentId:p.id}});await tx.auditLog.create({data:{instituteId:current.instituteId,actorId:current.actorId,action:'FEE_RAZORPAY_TEST_CAPTURED',entityType:'FeePayment',entityId:payment.id,requestId,metadata:{orderId:current.gatewayOrderId,paymentId:p.id,amountPaise:p.amount,testMode:true}}});return {state:'RECORDED'};}

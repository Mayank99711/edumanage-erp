import test from 'node:test';
import assert from 'node:assert/strict';
import { privateApiProtection } from '../src/shared/private-api-protection.js';
import { requireTenantMembership } from '../src/modules/access/authorization.js';
const origin = 'http://localhost:5173';
function check(path, method, supplied, configured=origin) {
  const headers = {};
  let calls=0, error;
  privateApiProtection(configured)({path,method,get:()=>supplied},{set:(k,v)=>headers[k]=v},e=>{calls++;error=e});
  assert.equal(calls,1);
  return {headers,error};
}
test('private reads are not cached, including error responses',()=>{
  for(const p of ['/auth/me','/institutes/a/portal','/platform/subscriptions','/AUTH/me']) {
    const r=check(p,'GET');assert.equal(r.headers['Cache-Control'],'no-store');assert.equal(r.error,undefined);
  }
});
test('private mutations reject missing, null, foreign and lookalike origins',()=>{
  for(const method of ['POST','PUT','PATCH','DELETE']) for(const supplied of [undefined,'null','https://attacker.test',origin+'.attacker.test']) {
    const r=check('/institutes/a/admin',method,supplied);assert.equal(r.error?.status,403);assert.equal(r.headers['Cache-Control'],'no-store');
  }
});
test('exact origin accepted; missing configuration fails closed',()=>{
  assert.equal(check('/platform/institutions','POST',origin).error,undefined);
  assert.equal(check('/auth/logout','POST',origin,'').error?.code,'INVALID_ORIGIN');
});
test('public discovery, webhook and unknown paths not reclassified',()=>{
  for(const p of ['/public/institutes','/webhooks/razorpay','/health/live','/authentic']) assert.deepEqual(check(p,'POST'),{headers:{},error:undefined});
});
test('tenant membership cannot be established from a mismatched user or institution',async()=>{
  const expected={id:'m',userId:'u',instituteId:'i',status:'ACTIVE',role:'STUDENT'};
  for(const row of [{...expected,userId:'other'},{...expected,instituteId:'other'}]) {
    const req={user:{id:'u'},params:{instituteId:'i'}};
    const error=await new Promise(resolve=>requireTenantMembership({tenantMembership:{findUnique:async()=>row}})(req,{},resolve));
    assert.equal(error?.code,'TENANT_ACCESS_DENIED');assert.equal(req.tenant,undefined);
  }
});

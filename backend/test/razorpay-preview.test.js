import test from 'node:test';
import assert from 'node:assert/strict';
import { initialProfile, previewEnvironment, databaseName, schoolId } from '../../scripts/lib/razorpay-preview-policy.mjs';
import { guardDatabase } from '../scripts/hierarchy/runner.js';
import { configurationState } from '../src/modules/fees/razorpay-policy.js';
const source = 'postgresql://test:example-only@localhost:5432/education_erp?schema=public';
const values = { DATABASE_URL: source.replace('/education_erp?', '/' + databaseName + '?'), RAZORPAY_SYNTHETIC_ONLY:'YES', RAZORPAY_ENABLED:'true', RAZORPAY_KEY_ID:'rzp_test_example', RAZORPAY_KEY_SECRET:'example-only', RAZORPAY_TEST_INSTITUTE_ID:schoolId };
test('local profile targets only separate database and requires explicit consent', () => {
  const output = initialProfile(source);
  assert.ok(output.includes('/' + databaseName + '?schema=public'));
  assert.ok(output.includes('RAZORPAY_SYNTHETIC_ONLY=NO'));
  assert.ok(output.includes('RAZORPAY_KEY_ID=\n'));
  assert.throws(() => initialProfile(source.replace('localhost','remote.example')));
  assert.throws(() => previewEnvironment({...values, RAZORPAY_SYNTHETIC_ONLY:'NO'}));
});
test('preview ignores inherited database and payment settings and disables unrelated providers', () => {
  const env = previewEnvironment(values, {DATABASE_URL:source, NODE_ENV:'production', SMTP_ENABLED:'true', CLOUDINARY_API_SECRET:'not-used', RAZORPAY_KEY_SECRET:'not-used'});
  assert.equal(env.DATABASE_URL, values.DATABASE_URL);
  assert.equal(env.NODE_ENV,'test'); assert.equal(env.SMTP_ENABLED,'false'); assert.equal(env.CLOUDINARY_API_SECRET,'');
  assert.equal(env.RAZORPAY_KEY_SECRET,values.RAZORPAY_KEY_SECRET);
  assert.equal(configurationState(env).reason,'READY');
  assert.equal(guardDatabase(env,databaseName),databaseName);
});
test('preview rejects ordinary ERP, other databases, nonpublic schema, missing keys and nonfixture tenant', () => {
  for (const change of [{DATABASE_URL:source},{DATABASE_URL:values.DATABASE_URL.replace(databaseName,'education_erp_rzp_verify_other')},{DATABASE_URL:values.DATABASE_URL.replace('schema=public','schema=private')},{RAZORPAY_KEY_ID:'not-a-test-key'},{RAZORPAY_KEY_SECRET:''},{RAZORPAY_TEST_INSTITUTE_ID:'other'}]) assert.throws(() => previewEnvironment({...values,...change}));
});
test('Razorpay seeding requires test environment, explicit consent and exact confirmation', () => {
  const env=previewEnvironment(values);
  assert.throws(() => guardDatabase({...env, NODE_ENV:'development'}, databaseName));
  assert.throws(() => guardDatabase({...env, ERP_ALLOW_TEST_DATABASE:'NO'}, databaseName));
  assert.throws(() => guardDatabase(env,'education_erp'));
  assert.throws(() => guardDatabase({...env,DATABASE_URL:values.DATABASE_URL.replace('localhost','remote.example')},databaseName));
});

import { NATIVE_TEST_FIXTURES, enabledTestInstitutes, paymentAvailability, onlineScope } from '../src/modules/fees/razorpay-policy.js';
import { stableId } from '../scripts/hierarchy/plan.js';
const multi={...values,RAZORPAY_TEST_SCOPE:'NATIVE_FIXTURES'};
const verifiedUser={id:'synthetic-user',status:'ACTIVE',emailVerifiedAt:new Date()};
test('native preview scope matches exactly the five seeded fixture identities',()=>{
 const env=previewEnvironment(multi),c=configurationState(env).configuration;
 assert.equal(enabledTestInstitutes(c).length,5);
 for(const [slug,id] of Object.entries(NATIVE_TEST_FIXTURES)){
  assert.equal(id,stableId('fixture:'+slug));
  const tenant={instituteId:id,membershipId:'membership',role:'STUDENT'};
  assert.equal(paymentAvailability(tenant,verifiedUser,env).enabled,true);
  assert.equal(onlineScope(tenant,verifiedUser,c).instituteId,id);
  assert.equal(onlineScope({...tenant,role:'PARENT'},verifiedUser,c).enrollment.guardians.some.guardian.userId,verifiedUser.id);
 }
 const other={instituteId:stableId('fixture:sports-academy'),membershipId:'membership',role:'STUDENT'};
 assert.equal(paymentAvailability(other,verifiedUser,env).enabled,false);
 assert.throws(()=>onlineScope(other,verifiedUser,c));
 assert.throws(()=>onlineScope({...other,instituteId:NATIVE_TEST_FIXTURES.school,role:'EMPLOYEE'},verifiedUser,c));
});
test('multi-fixture scope fails closed outside exact isolated opt-in profile',()=>{
 const env=previewEnvironment(multi);
 for(const change of [{NODE_ENV:'development'},{NODE_ENV:'production'},{ERP_ALLOW_TEST_DATABASE:'NO'},{RAZORPAY_SYNTHETIC_ONLY:'NO'},{DATABASE_URL:source},{DATABASE_URL:values.DATABASE_URL.replace(databaseName,'education_erp_rzp_verify_other')},{DATABASE_URL:values.DATABASE_URL.replace('public','private')},{RAZORPAY_TEST_SCOPE:'ALL'},{RAZORPAY_TEST_INSTITUTE_ID:stableId('fixture:college')}])assert.notEqual(configurationState({...env,...change}).reason,'READY');
 assert.equal(enabledTestInstitutes(configurationState(previewEnvironment(values,{RAZORPAY_TEST_SCOPE:'NATIVE_FIXTURES'})).configuration).length,1);
});

import {verifyPreviewAuthentication} from '../../scripts/lib/razorpay-preview-policy.mjs';
test('read-only authentication probe reports HTTP rejection without returning provider data',async()=>{
 const c=configurationState(previewEnvironment(multi)).configuration;
 await verifyPreviewAuthentication(c,async(url,options)=>{
  assert.equal(url,'https://api.razorpay.com/v1/orders?count=1');assert.equal(options.redirect,'error');assert.ok(options.headers.Authorization.startsWith('Basic '));assert.equal(options.body,undefined);
  return {ok:true,status:200};
 });
 await assert.rejects(()=>verifyPreviewAuthentication(c,async()=>({ok:false,status:401})),/HTTP 401/);
 await assert.rejects(()=>verifyPreviewAuthentication(c,async()=>{throw Error(c.secret)}),/connection failed/);
});

test('offline QA preview keeps isolation and strips inherited and saved payment credentials',()=>{
 const env=previewEnvironment({...multi,RAZORPAY_KEY_ID:'',RAZORPAY_KEY_SECRET:''},{RAZORPAY_KEY_SECRET:'inherited'},{paymentRequired:false});
 assert.equal(env.DATABASE_URL,values.DATABASE_URL);assert.equal(env.RAZORPAY_ENABLED,'false');assert.equal(env.RAZORPAY_KEY_ID,'');assert.equal(env.RAZORPAY_KEY_SECRET,'');assert.equal(configurationState(env).reason,'DISABLED');
 for(const change of [{DATABASE_URL:source},{RAZORPAY_SYNTHETIC_ONLY:'NO'},{RAZORPAY_TEST_INSTITUTE_ID:'other'}])assert.throws(()=>previewEnvironment({...multi,...change},{},{paymentRequired:false}));
});

test('all synthetic scope includes newly created test tenant but preserves payer and database isolation',()=>{
 const env=previewEnvironment({...values,RAZORPAY_TEST_SCOPE:'ALL_SYNTHETIC'});
 const c=configurationState(env).configuration;
 const tenant={instituteId:stableId('new-synthetic-school'),membershipId:'membership',role:'STUDENT'};
 assert.equal(c.allSynthetic,true);assert.equal(c.webhookSecret,undefined);
 assert.equal(paymentAvailability(tenant,verifiedUser,env).enabled,true);
 assert.equal(onlineScope(tenant,verifiedUser,c).instituteId,tenant.instituteId);
 assert.throws(()=>onlineScope({...tenant,role:'TEACHER'},verifiedUser,c));
 assert.throws(()=>onlineScope(tenant,{...verifiedUser,emailVerifiedAt:null},c));
 for(const change of [{NODE_ENV:'development'},{NODE_ENV:'production'},{ERP_ALLOW_TEST_DATABASE:'NO'},{RAZORPAY_SYNTHETIC_ONLY:'NO'},{DATABASE_URL:source},{DATABASE_URL:values.DATABASE_URL.replace(databaseName,'education_erp_rzp_verify_other')},{DATABASE_URL:values.DATABASE_URL.replace('public','private')}])assert.notEqual(configurationState({...env,...change}).reason,'READY');
});

import {allSyntheticProfile} from '../../scripts/lib/razorpay-preview-policy.mjs';
test('enable-all updates only the local profile scope and refuses the ordinary ERP database',()=>{
 const parse=text=>Object.fromEntries(text.split(/\r?\n/).filter(line=>line.includes('=')).map(line=>{const index=line.indexOf('=');return [line.slice(0,index),line.slice(index+1)];}));
 const text=Object.entries({...values,RAZORPAY_TEST_SCOPE:'SINGLE'}).map(([k,v])=>`${k}=${v}`).join('\n');
 const updated=allSyntheticProfile(text,parse);
 assert.deepEqual(parse(updated),{...values,RAZORPAY_TEST_SCOPE:'ALL_SYNTHETIC'});
 assert.equal(allSyntheticProfile(updated,parse),updated);
 assert.throws(()=>allSyntheticProfile(text.replace(values.DATABASE_URL,source),parse));
 assert.throws(()=>allSyntheticProfile(text.replace('RAZORPAY_SYNTHETIC_ONLY=YES','RAZORPAY_SYNTHETIC_ONLY=NO'),parse));
});

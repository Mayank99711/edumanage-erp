import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { studentRoutes } from '../src/modules/students/routes.js';
import { errorHandler } from '../src/shared/errors.js';

const origin = 'http://localhost:5173';
const tenant = 'fixture-institute';
const user = 'fixture-admin';
const prefix = '/institutes/:instituteId/students';
const expected = [
  ['get','/'], ['get','/:id'], ['get','/:id/academic-summary'],
  ['patch','/:id/contact'], ['patch','/:id/status'],
  ['post','/:id/activate-membership'], ['post','/:id/guardians'],
  ['post','/:id/guardians/link'], ['post','/:id/guardians/:guardianId/activate-membership'],
  ['delete','/:id/guardians/:guardianId'], ['get','/directory/guardians'],
  ['post','/:id/guardians/:guardianId/restore'], ['post','/memberships/:userId/reauthorize']
];

test('student route composition preserves all thirteen ordered endpoints and the four shared guards', () => {
  const router = studentRoutes({}, origin);
  assert.equal(router.stack.slice(0,4).every(layer => !layer.route),true);
  assert.equal(router.stack.at(-1).handle.length,4);
  assert.deepEqual(router.stack.filter(layer=>layer.route).map(({route})=>[Object.keys(route.methods)[0],route.path]), expected);
});

async function request(db, path='/', options={}, cookie=false) {
  const app=express();
  app.use((req,res,next)=>{req.cookies=cookie?{edumanage_session:'synthetic-session-token'}:{};next();});
  app.use(prefix,studentRoutes(db,origin));
  app.use(errorHandler);
  const server=app.listen(0,'127.0.0.1');
  try {
    await new Promise((resolve,reject)=>{if(server.listening)resolve();else {server.once('listening',resolve);server.once('error',reject);}});
    const response=await fetch(`http://127.0.0.1:${server.address().port}/institutes/${tenant}/students${path}`,options);
    return {status:response.status,cache:response.headers.get('cache-control'),body:await response.json()};
  } finally { await new Promise(resolve=>server.close(resolve)); }
}

test('student routes reject unauthenticated requests and wrong-origin mutations before database access',async()=>{
  const db=new Proxy({}, {get(){throw Error('Unexpected database access');}});
  const get=await request(db);
  assert.equal(get.status,401);assert.equal(get.cache,'no-store');assert.equal(get.body.error.code,'UNAUTHENTICATED');
  const patch=await request(db,'/any/contact',{method:'PATCH',headers:{origin:'http://untrusted.example.test'}});
  assert.equal(patch.status,403);assert.equal(patch.body.error.code,'INVALID_ORIGIN');
});

function directoryDb(membershipTenant=tenant) {
  const calls=[];
  const membership={id:'fixture-membership',instituteId:membershipTenant,userId:user,role:'INSTITUTE_ADMIN',status:'ACTIVE'};
  const db={authSession:{findUnique:async()=>({id:'fixture-session',expiresAt:new Date(Date.now()+60000),user:{id:user,status:'ACTIVE'}})},
    tenantMembership:{findUnique:async()=>membership,findFirst:async()=>membership},permission:{findUnique:async({where})=>{calls.push(['permission',where]);return {id:'fixture-permission'};}},
    studentEnrollment:{findMany:async q=>{calls.push(['findMany',q.where]);return [];},count:async q=>{calls.push(['count',q.where]);return 0;}},$transaction:async operations=>Promise.all(operations)};
  return {db,calls};
}

test('student directory keeps tenant filtering and permission checks after route extraction',async()=>{
  const {db,calls}=directoryDb();const result=await request(db,'/?page=1&limit=15',{},true);
  assert.equal(result.status,200);assert.deepEqual(result.body.items,[]);
  assert.deepEqual(calls,[['permission',{code:'students.view'}],['findMany',{instituteId:tenant}],['count',{instituteId:tenant}]]);
});

test('student directory rejects a membership from another tenant before reading records',async()=>{
  const {db,calls}=directoryDb('different-institute');const result=await request(db,'/',{},true);
  assert.equal(result.status,403);assert.equal(result.body.error.code,'TENANT_ACCESS_DENIED');assert.deepEqual(calls,[]);
});

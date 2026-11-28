import test from 'node:test';
import assert from 'node:assert/strict';
import { employeeWorkspaceService } from '../src/modules/employee-workspace/services/employee-workspace.service.js';
import { studentPortalService } from '../src/modules/student-portal/services/student-portal.service.js';

const tenant = { instituteId: 'school-a', membershipId: 'membership-a', role: 'STUDENT' };
const parent = { ...tenant, role: 'PARENT' };
const staff = { ...tenant, role: 'EMPLOYEE' };
const user = { id: 'user-a', fullName: 'Test User', email: 'test@example.test' };
const item = { id: 'enrollment-a', mediaKey: 'private/photo', course: { id: 'course-a', mediaKey: 'private/course' }, academicClass: null, collegeSemester: null };
function fake() {
  const calls = [];
  const spy = (name, value) => async (query) => { calls.push([name, query]); return value; };
  const db = {
    user: { findUnique: spy('user', { id: user.id, status: 'ACTIVE', emailVerifiedAt: new Date() }) },
    studentProfile: { findUnique: spy('student', { id: 'profile-a' }), findMany: spy('students', []) },
    guardianProfile: { findUnique: spy('guardian', { id: 'guardian-a' }) },
    institute: { findUnique: spy('institute', { name: 'School', mediaKey: 'private/logo', academicMode: 'SCHOOL', type: { slug: 'school' } }) },
    studentEnrollment: { findFirst: spy('enrollment', item), findMany: spy('enrollments', [item]), count: spy('count', 1) },
    academicResult: { findMany: spy('results', []) },
    $transaction: async queries => Promise.all(queries)
  };
  return { db, calls };
}
test('student profile uses authenticated identity, tenant and protected image flags', async () => {
  const { db, calls } = fake();
  const service = studentPortalService(db);
  await service.assertAccess(tenant, user.id);
  const result = await service.profile(tenant, user.id);
  assert.equal(result.institute.hasImage, true);
  assert.equal(result.photoEnrollmentId, item.id);
  assert.equal(result.instituteId, tenant.instituteId);
  assert.equal(result.institute.mediaKey, undefined);
  assert.deepEqual(calls.find(([n])=>n==='enrollment')[1].where, { instituteId: tenant.instituteId, status:'ACTIVE', student:{userId:user.id}, mediaKey:{not:null} });
});
test('parent profile has no student photo lookup and child selection intersects guardian scope', async () => {
  const { db, calls } = fake();
  const service = studentPortalService(db);
  const profile = await service.profile(parent, user.id);
  assert.equal(profile.photoEnrollmentId, null);
  assert.equal(calls.some(([n])=>n==='enrollment'),false);
  await service.list(parent, user.id, 'COMPLETED', { page:2, limit:12, studentId:'child-a' });
  const query = calls.find(([n])=>n==='enrollments')[1];
  assert.deepEqual(query.where, { instituteId:tenant.instituteId,status:'COMPLETED',guardians:{some:{instituteId:tenant.instituteId,active:true,guardian:{userId:user.id}}},studentId:'child-a' });
  assert.equal(query.skip,12);
  assert.deepEqual(calls.find(([n])=>n==='count')[1].where, query.where);
});
test('active history response preserves pagination and legacy program flags without media keys', async () => {
  const { db } = fake();
  const result = await studentPortalService(db).list(tenant,user.id,'ACTIVE',{page:1,limit:20});
  assert.deepEqual(result.meta,{total:1,page:1,limit:20,totalPages:1});
  assert.equal(result.items[0].legacyProgram,true);
  assert.equal(result.items[0].hasImage,true);
  assert.equal(result.items[0].course.hasImage,true);
  assert.equal('mediaKey' in result.items[0],false);
  assert.equal('mediaKey' in result.items[0].course,false);
});
test('student portal rejects unverified identities and unsupported roles before protected lookups', async () => {
  const { db,calls } = fake();
  const service = studentPortalService(db);
  db.user.findUnique = async () => ({status:'ACTIVE',emailVerifiedAt:null});
  await assert.rejects(service.assertAccess(tenant,user.id),{code:'VERIFICATION_REQUIRED'});
  await assert.rejects(service.profile(staff,user.id),{code:'MEDIA_ACCESS_DENIED'});
  assert.equal(calls.length,0);
});
test('missing or cross-tenant enrollment is not disclosed, summary retains status scope', async () => {
  const { db,calls } = fake();
  db.studentEnrollment.findFirst = async query => { calls.push(['enrollment',query]); return null; };
  const service = studentPortalService(db);
  await assert.rejects(service.enrollment(tenant,user.id,'other-tenant-id'),{code:'NOT_FOUND'});
  await assert.rejects(service.summary(parent,user.id,'other-tenant-id',true),{code:'NOT_FOUND'});
  assert.equal(calls[0][1].where.instituteId,tenant.instituteId);
  assert.equal(calls[0][1].where.status,'ACTIVE');
  assert.equal(calls[1][1].where.status,'COMPLETED');
  assert.equal(calls[1][1].where.guardians.some.guardian.userId,user.id);
  assert.equal(calls.some(([name])=>name==='results'),false);
});
test('academic-student list intersects active and completed enrollments with current guardian',async()=>{
  const {db,calls}=fake();
  await studentPortalService(db).academicStudents(parent,user.id);
  const scope=calls[0][1].where.enrollments.some;
  assert.deepEqual(scope.status,{in:['ACTIVE','COMPLETED']});
  assert.equal(scope.instituteId,tenant.instituteId);
  assert.equal(scope.guardians.some.guardian.userId,user.id);
});
test('employee workspace preserves deduplicated permission projection and hides storage keys', async()=>{
  let query;
  const db={employee:{findFirst:async q=>{query=q;return {id:'employee-a',mediaKey:'private/employee',membership:{institute:{name:'School',mediaKey:'private/logo'},assignedRoles:[{role:{name:'Teacher',permissions:[{permission:{code:'timetable.view'}},{permission:{code:'attendance.view'}}]}},{role:{name:'Staff',permissions:[{permission:{code:'attendance.view'}}]}}]}};}}};
  const data=await employeeWorkspaceService(db).profile(staff,user);
  assert.deepEqual(data.permissions,['attendance.view','timetable.view']);
  assert.deepEqual(data.roles,['Teacher','Staff']);
  assert.deepEqual(data.user,{fullName:user.fullName,email:user.email});
  assert.equal(data.profile.hasImage,true);
  assert.equal('mediaKey' in data.profile,false);
  assert.equal(query.where.instituteId,staff.instituteId);
  assert.equal(query.where.membershipId,staff.membershipId);
  assert.equal(query.where.membership.userId,user.id);
  assert.equal(query.select.membership.select.assignedRoles.where.instituteId,staff.instituteId);
});
test('employee workspace denies wrong role, missing membership and empty active roles',async()=>{
  let calls=0;
  const db={employee:{findFirst:async()=>{calls++;return {membership:{assignedRoles:[]}};}}};
  const service=employeeWorkspaceService(db);
  await assert.rejects(service.profile(tenant,user),{code:'EMPLOYEE_ACCESS_DENIED'});
  await assert.rejects(service.profile({...staff,membershipId:null},user),{code:'EMPLOYEE_ACCESS_DENIED'});
  assert.equal(calls,0);
  await assert.rejects(service.profile(staff,user),{code:'EMPLOYEE_ACCESS_DENIED'});
  assert.equal(calls,1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {academicHistoryScope,academicStudentsScope} from '../src/modules/student-portal/history-policy.js';
const student={instituteId:'tenant-a',role:'STUDENT'},parent={...student,role:'PARENT'};
test('active and completed student history preserve authenticated student and tenant scope',()=>{
 for(const status of ['ACTIVE','COMPLETED'])assert.deepEqual(academicHistoryScope(student,'user-a',status,'child-a'),{instituteId:'tenant-a',status,student:{userId:'user-a'},studentId:'child-a'});
});
test('parent child filter intersects authorized active guardian links without widening access',()=>{
 for(const status of ['ACTIVE','COMPLETED'])assert.deepEqual(academicHistoryScope(parent,'user-p',status,'other-child'),{instituteId:'tenant-a',status,guardians:{some:{instituteId:'tenant-a',active:true,guardian:{userId:'user-p'}}},studentId:'other-child'});
});
test('child selector only considers authorized current or completed enrollments',()=>{
 assert.deepEqual(academicStudentsScope(parent,'user-p'),{enrollments:{some:{instituteId:'tenant-a',status:{in:['ACTIVE','COMPLETED']},guardians:{some:{instituteId:'tenant-a',active:true,guardian:{userId:'user-p'}}}}}});
 assert.equal(academicStudentsScope(student,'user-a').enrollments.some.student.userId,'user-a');
});
test('history rejects administrative roles, missing identities and unsupported statuses',()=>{
 assert.throws(()=>academicHistoryScope({...parent,role:'INSTITUTE_ADMIN'},'u','ACTIVE'));
 assert.throws(()=>academicStudentsScope(parent,null));
 assert.throws(()=>academicHistoryScope(parent,'u','SUSPENDED'),{code:'VALIDATION_ERROR'});
});

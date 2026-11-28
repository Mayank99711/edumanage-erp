import test from 'node:test';
import assert from 'node:assert/strict';
import {admissionOptions,validateSelection,newAdmissionMode} from '../src/modules/admissions/intake.js';
import {assertAdmissionMode} from '../src/modules/platform/institution-policy.js';
const institute={id:'tenant-a'};
function fixture(slug,academicMode='LEGACY'){
 const calls=[];
 const query=(name,rows)=>async q=>{calls.push([name,q.where]);return rows;};
 return {calls,db:{institute:{findUnique:async()=>({id:institute.id,academicMode,type:{slug}})},academicSession:{findMany:query('sessions',[{id:'s'}]),findFirst:query('session',{id:'s'})},academicClass:{findMany:query('classes',[{id:'class',sessionId:'s'},{id:'closed',sessionId:'closed'}]),findFirst:query('class',{id:'class'})},academicCourse:{findMany:query('courses',[{id:'course'}]),findFirst:query('course',{id:'course'})},collegeSemester:{findMany:query('semesters',[{id:'sem'}]),findFirst:query('semester',{id:'sem'})}}};
}
test('legacy school options return only open-session classes, never query courses',async()=>{const {db,calls}=fixture('school');const o=await admissionOptions(db,institute);assert.equal(o.academicMode,'SCHOOL');assert.deepEqual(o.classes,[{id:'class',sessionId:'s'}]);assert.deepEqual(o.courses,[]);assert.ok(!calls.some(([n])=>n==='courses'));assert.ok(calls.every(([,q])=>q.instituteId===institute.id));});
test('legacy coaching options return only courses',async()=>{const {db,calls}=fixture('coaching-centre');const o=await admissionOptions(db,institute);assert.equal(o.academicMode,'COACHING');assert.deepEqual(o.classes,[]);assert.deepEqual(o.courses,[{id:'course'}]);assert.ok(!calls.some(([n])=>n==='classes'));});
test('explicit hybrid retains both options',async()=>{const {db}=fixture('school','HYBRID');const o=await admissionOptions(db,institute);assert.equal(o.classes.length,1);assert.equal(o.courses.length,1);});
test('explicit college returns semester options only',async()=>{const {db}=fixture('college','COLLEGE');const o=await admissionOptions(db,institute);assert.deepEqual(o.classes,[]);assert.deepEqual(o.courses,[]);assert.deepEqual(o.collegeSemesters,[{id:'sem'}]);});
test('school rejects forged new course admission before program lookup',async()=>{const {db,calls}=fixture('school');await assert.rejects(validateSelection(db,institute.id,{sessionId:'s',courseId:'course'}),{code:'ACADEMIC_MODE_DENIED'});assert.equal(calls.length,0);});
test('coaching rejects forged new school admission',async()=>{const {db}=fixture('coaching-centre');await assert.rejects(validateSelection(db,institute.id,{sessionId:'s',classId:'class'}),{code:'ACADEMIC_MODE_DENIED'});});
test('valid school admission remains scoped to tenant and session',async()=>{const {db,calls}=fixture('school');await validateSelection(db,institute.id,{sessionId:'s',classId:'class'});assert.deepEqual(calls[1][1],{id:'class',instituteId:'tenant-a',sessionId:'s',active:true});});
test('explicit hybrid permits course admission with tenant scope',async()=>{const {db,calls}=fixture('school','HYBRID');await validateSelection(db,institute.id,{sessionId:'s',courseId:'course'});assert.deepEqual(calls[1][1],{id:'course',instituteId:'tenant-a',active:true});});
test('unclassified and unconfigured college require explicit valid setup',()=>{for(const academicKind of ['UNCLASSIFIED','COLLEGE'])assert.throws(()=>newAdmissionMode({academicMode:'LEGACY',academicKind}),{code:'ACADEMIC_MODE_REQUIRED'});});
test('historical legacy approval policy is unchanged',()=>assert.doesNotThrow(()=>assertAdmissionMode('LEGACY',{courseId:'course'})));

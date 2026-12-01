import test from 'node:test';
import assert from 'node:assert/strict';
import { academicService } from '../src/modules/academics/services/academic.service.js';

const context = { instituteId: 'tenant-a', userId: 'admin', requestId: 'req' };
const models = { sections: 'academicSection', classes: 'academicClass', subjects: 'academicSubject', categories: 'operationalCategory', courses: 'academicCourse', batches: 'courseBatch', 'academic-sessions': 'academicSession' };
function fixture({ resource = 'sections', mode = 'SCHOOL', kind = 'school', active = false, absent = false, invalidParent = '', closedSession = false, conflict = false, badDates = false, failAudit = false } = {}) {
  const model = models[resource];
  const existing = { id: 'record', instituteId: context.instituteId, active, name: 'B', code: 'B', classId: 'class', sessionId: 'session', courseId: 'course', parentId: 'category', categoryId: 'category', type: 'COURSE', capacity: 35, startDate: new Date(badDates ? '2025-01-01' : '2026-04-01'), endDate: new Date('2026-05-01') };
  const writes = [], audits = [], reads = [];
  const tx = { institute: { findUnique: async ({where}) => { assert.equal(where.id, context.instituteId); return { academicMode: mode, type: {slug:kind} }; } }, auditLog: { create: async ({data}) => { if(failAudit) throw new Error('audit failed'); audits.push(data); } } };
  const parents = { academicClass: { id: 'class', sessionId: 'session' }, academicSession: { id: 'session', startDate: new Date('2026-01-01'), endDate: new Date('2027-01-01') }, academicCourse: {id:'course'}, operationalCategory:{id:'category',type:'COURSE',parentId:null} };
  for(const key of new Set([...Object.keys(parents), model])) {
    tx[key] = {
      findFirst: async ({where}) => {
        assert.equal(where.instituteId,context.instituteId);
        reads.push([key,where]);
        if(where.id==='record') { assert.equal(key,model); return absent ? null : existing; }
        assert.equal(where.active,true);
        if(key==='academicSession') assert.equal(where.closed,false);
        if(key==='operationalCategory') assert.equal(where.type,'COURSE');
        return invalidParent===key || (closedSession && key==='academicSession') ? null : parents[key];
      },
      updateMany: async query => { assert.equal(key,model); assert.deepEqual(query,{where:{id:'record',instituteId:context.instituteId,active:false},data:{active:true}}); if(conflict)return {count:0}; writes.push(query); return {count:1}; }
    };
  }
  const db = {$transaction:async (fn,opts)=>{assert.deepEqual(opts,{isolationLevel:'Serializable'});try{return await fn(tx);}catch(e){writes.length=0;audits.length=0;throw e;}}};
  return {run:()=>academicService(db).activate(context,resource,{model},'record'), writes,audits,reads};
}
test('reactivating a section changes only its existing tenant-scoped status and audits the action',async()=>{
 const f=fixture(); await f.run(); assert.equal(f.writes.length,1); assert.deepEqual(f.reads.map(([model])=>model),['academicSection','academicClass','academicSession']); assert.deepEqual(f.audits,[{actorId:'admin',instituteId:'tenant-a',action:'ACADEMIC_REACTIVATED',entityType:'academicSection',entityId:'record',requestId:'req'}]);
});
for(const [resource,mode,kind] of [['classes','SCHOOL','school'],['subjects','SCHOOL','school'],['categories','SCHOOL','school'],['courses','COACHING','coaching-centre'],['batches','COACHING','coaching-centre']]) {
 test(`reactivates ${resource} with the existing reference rules`,async()=>{const f=fixture({resource,mode,kind});await f.run();assert.equal(f.writes.length,1);assert.equal(f.audits.length,1);});
}
for(const [name,options,code] of [
 ['missing or foreign-tenant record',{absent:true},'NOT_FOUND'],
 ['already active record',{active:true},'ALREADY_ACTIVE'],
 ['inactive parent class',{invalidParent:'academicClass'},'INVALID_REFERENCE'],
 ['closed or inactive session',{closedSession:true},'INVALID_REFERENCE'],
 ['incompatible academic mode',{mode:'COACHING',kind:'coaching-centre'},'ACADEMIC_MODE_DENIED'],
 ['concurrent activation',{conflict:true},'ACTIVATION_CONFLICT'],
 ['academic session reopening',{resource:'academic-sessions'},'ACTIVATION_NOT_SUPPORTED'],
 ['inactive parent category',{resource:'categories',invalidParent:'operationalCategory'},'INVALID_REFERENCE'],
 ['unavailable course category',{resource:'courses',mode:'COACHING',kind:'coaching-centre',invalidParent:'operationalCategory'},'INVALID_REFERENCE'],
 ['inactive batch course',{resource:'batches',mode:'COACHING',kind:'coaching-centre',invalidParent:'academicCourse'},'INVALID_REFERENCE'],
 ['batch dates outside session',{resource:'batches',mode:'COACHING',kind:'coaching-centre',badDates:true},'INVALID_BATCH_DATES'],
]) test(`rejects ${name} without writes or audits`,async()=>{const f=fixture(options);await assert.rejects(f.run(),{code});assert.equal(f.writes.length,0);assert.equal(f.audits.length,0);});
test('status and audit are in the same transaction; audit failure rejects the operation',async()=>{const f=fixture({failAudit:true});await assert.rejects(f.run(),/audit failed/);assert.equal(f.writes.length,0);});

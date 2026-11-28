import test from 'node:test';
import assert from 'node:assert/strict';
import {assertNewCourseContent,canAddCourseContent} from '../src/modules/lms/academic-mode.js';
function db(slug,academicMode){return {institute:{findUnique:async q=>{assert.equal(q.where.id,'tenant-a');return {id:'tenant-a',academicMode,type:{slug}}}}};}
for(const [slug,mode,allowed] of [['school','LEGACY',false],['school','SCHOOL',false],['coaching','LEGACY',true],['coaching','COACHING',true],['school','HYBRID',true],['college','COLLEGE',false],['unknown','LEGACY',false],['school','COACHING',false]])test(`${slug}/${mode}: new LMS content allowed=${allowed}`,async()=>{assert.equal(await canAddCourseContent(db(slug,mode),'tenant-a'),allowed);if(!allowed)await assert.rejects(assertNewCourseContent(db(slug,mode),'tenant-a'),e=>['ACADEMIC_MODE_DENIED','ACADEMIC_MODE_REQUIRED'].includes(e.code));});
test('unexpected database errors fail closed',async()=>{await assert.rejects(canAddCourseContent({institute:{findUnique:async()=>{throw Error('offline')}}},'tenant-a'),/offline/);});

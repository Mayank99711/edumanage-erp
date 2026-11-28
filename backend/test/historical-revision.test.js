import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalRevision,effectiveTranscripts,cumulative} from '../src/modules/assessments/completion-policy.js';
const prior={subjects:[{subjectId:'a',subject:'Mathematics',credits:4,pointsHundredths:700,passed:true}]};
const grade=(pointsHundredths,passed=true)=>[{subjectId:'a',pointsHundredths,passed}];
test('approved historic grade correction updates cumulative GPA without replacing previous record',()=>{const r=historicalRevision(prior,grade(900),'CORRECTION',true);assert.equal(r.sgpa,9);assert.equal(prior.subjects[0].pointsHundredths,700);const rows=[{id:'old',kind:'COLLEGE_TRANSCRIPT',snapshot:prior},{id:'new',kind:'COLLEGE_REVISION',snapshot:{...r,priorRecordId:'old'}}];assert.equal(cumulative(effectiveTranscripts(rows).map(x=>x.snapshot)).cgpa,9);});
test('historic correction cannot invalidate progression',()=>assert.throws(()=>historicalRevision(prior,grade(200,false),'CORRECTION',true),/preserves pass/));
test('current semester correction may change pass decision',()=>assert.equal(historicalRevision(prior,grade(200,false),'CORRECTION',false).allPassed,false));
test('historical retake is refused',()=>assert.throws(()=>historicalRevision({...prior,subjects:[{...prior.subjects[0],passed:false}]},grade(900),'RETAKE',true),/preserves pass/));

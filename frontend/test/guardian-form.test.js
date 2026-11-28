import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyGuardian,guardianProblem,guardianPayload} from '../src/features/admissions/model/guardian-form.js';
const form={guardianName:' Example Parent ',guardianRelationship:'Parent',guardianPhone:'1234567890',guardianEmail:''};
test('blank guardian contact can be omitted',()=>{assert.equal(guardianProblem(emptyGuardian),'');assert.deepEqual(guardianPayload(emptyGuardian),{guardianName:null,guardianRelationship:null,guardianPhone:null,guardianEmail:null});});
test('complete contact accepted without email',()=>{assert.equal(guardianProblem(form),'');assert.equal(guardianPayload(form).guardianName,'Example Parent');});
test('partial contact and invalid phone or email fail before submission',()=>{for(const v of [{guardianName:'Parent'},{...form,guardianPhone:'-------'},{...form,guardianEmail:'wrong'}])assert.notEqual(guardianProblem(v),'');});

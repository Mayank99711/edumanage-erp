import test from 'node:test';
import assert from 'node:assert/strict';
import {validateGuardian, guardianSaveError} from '../src/features/admissions/model/guardian-create.js';
const valid={fullName:' Test Parent ',email:'PARENT@example.test ',phone:'9876543210',occupation:'',relationship:'FATHER',primaryContact:true};
test('valid guardian is normalized without losing relationship',()=>{const r=validateGuardian(valid);assert.equal(r.error,'');assert.equal(r.payload.email,'parent@example.test');assert.equal(r.payload.fullName,'Test Parent');assert.equal(r.payload.primaryContact,true);});
test('required fields and invalid phone are rejected',()=>{for(const data of [{fullName:''},{email:'wrong'},{phone:'--------'},{relationship:'INVALID'},{occupation:'a'.repeat(121)}])assert.notEqual(validateGuardian({...valid,...data}).error,'');});
test('duplicate account gives linking guidance',()=>assert.match(guardianSaveError({response:{status:409,data:{error:{code:'ACCOUNT_EXISTS',message:'Account exists'}}}}),/Existing guardian access/));
test('server errors expose useful code context',()=>assert.match(guardianSaveError({response:{status:403,data:{error:{message:'Forbidden',requestId:'abc'}}}}),/Forbidden.*abc/));
test('network failure advises checking before retrying',()=>assert.match(guardianSaveError({}),/before retrying/));

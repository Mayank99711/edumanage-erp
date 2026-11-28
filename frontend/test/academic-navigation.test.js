import test from 'node:test';
import assert from 'node:assert/strict';
import {academicNavigationAllowed as allowed} from '../src/layouts/academic-navigation.js';
for(const [academicKind,academicMode,school,coaching] of [['SCHOOL','LEGACY',true,false],['COACHING','LEGACY',false,true],['SCHOOL','SCHOOL',true,false],['COLLEGE','COLLEGE',false,false],['SCHOOL','HYBRID',true,true],['COACHING','COACHING',false,true],['SCHOOL','COACHING',false,false]])test(`${academicKind}/${academicMode}`,()=>{const c={academicKind,academicMode};for(const k of ['classes','sections'])assert.equal(allowed(c,k),school);for(const k of ['courses','batches','learning'])assert.equal(allowed(c,k),coaching);assert.equal(allowed(c,'employees'),true);});
test('unloaded context does not expose incompatible academic links',()=>{assert.equal(allowed(null,'courses'),false);assert.equal(allowed(null,'classes'),false);});

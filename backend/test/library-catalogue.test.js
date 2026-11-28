import test from 'node:test';import assert from 'node:assert/strict';import {libraryChange} from '../src/modules/operations/policy.js';
const book={version:2,active:true,copies:10};const edit={action:'EDIT',version:2,title:'Title',author:'Author',catalogCode:'LIB-001',copies:3};
test('catalogue edit changes only allowed fields',()=>assert.deepEqual(libraryChange(book,{...edit,instituteId:'other'},2,2),{title:'Title',author:'Author',catalogCode:'LIB-001',copies:3,version:{increment:1}}));
test('copies cannot go below open loans',()=>assert.throws(()=>libraryChange(book,edit,4,4),{status:409}));
test('stale version denied',()=>assert.throws(()=>libraryChange(book,{...edit,version:1},0,0),{status:409}));
test('deletion allowed only without history',()=>{assert.equal(libraryChange(book,{action:'DELETE',version:2},0,0),null);assert.throws(()=>libraryChange(book,{action:'DELETE',version:2},0,1),{status:409});});
test('archive cannot strand active loans',()=>{assert.throws(()=>libraryChange(book,{action:'ARCHIVE',version:2},1,1),{status:409});assert.deepEqual(libraryChange(book,{action:'ARCHIVE',version:2},0,3),{active:false,version:{increment:1}});});
test('archived books can be restored but not edited',()=>{assert.throws(()=>libraryChange({...book,active:false},edit,0,0),{status:409});assert.deepEqual(libraryChange({...book,active:false},{action:'RESTORE',version:2},0,0),{active:true,version:{increment:1}});});

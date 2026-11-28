import test from 'node:test';import assert from 'node:assert/strict';import {institutionCover} from '../src/features/public/model/institution-content.js';
const url='https://res.cloudinary.com/test/image/upload/v1/campus.jpg',content=url+' | Campus';
test('published API cover',()=>assert.deepEqual(institutionCover([{title:'Home: Campus',content}]),{url,caption:'Campus'}));
test('draft not used',()=>assert.equal(institutionCover([{title:'Home: Campus',content,published:false}]),null));
test('no cover fallback',()=>assert.equal(institutionCover([]),null));
test('no gallery substitution',()=>assert.equal(institutionCover([{title:'Gallery: Campus',content}]),null));
test('untrusted URL rejected',()=>assert.equal(institutionCover([{title:'Home: Campus',content:'https://example.org/campus.jpg | Campus'}]),null));

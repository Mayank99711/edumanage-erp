import test from 'node:test';
import assert from 'node:assert/strict';
import { sectionContext, sectionCapacity, sectionClassOptions, sectionClassLabel, sectionListParams } from '../src/features/academics/model/section-display.js';

test('same section name in two classes retains its actual class and session labels', () => {
  const a = { name: 'A', academicClass: { name: 'Class 1', code: 'C1', session: { name: '2026–2027' } } };
  const b = { name: 'A', academicClass: { name: 'Class 2', code: 'C2', session: { name: '2025–2026' } } };
  assert.deepEqual(sectionContext(a), {className:'Class 1', classCode:'C1', sessionName:'2026–2027'});
  assert.equal(sectionContext(b).className, 'Class 2');
  assert.equal(sectionContext(b).sessionName, '2025–2026');
  assert.equal(sectionContext({}).className, 'Class unavailable');
});

test('capacity display distinguishes zero enrollments, missing values and over-capacity records', () => {
  assert.deepEqual(sectionCapacity({ capacity: 30, _count: {studentEnrollments:0} }), { enrolled:0, capacity:30, overCapacity:false });
  assert.deepEqual(sectionCapacity({capacity:null}), { enrolled:null, capacity:null, overCapacity:false });
  assert.deepEqual(sectionCapacity({ capacity: 30, _count:{studentEnrollments:31} }), { enrolled:31, capacity:30, overCapacity:true });
});

test('historical classes stay filterable but only active classes in open sessions are creatable', () => {
  const classes = [{id:'a', name:'Class 1', code:'C1', sessionId:'now', active:true},{id:'b', name:'Class 1', code:'C1', sessionId:'old', active:true},{id:'c', name:'Class 2', code:'C2', sessionId:'now', active:false}];
  const sessions = [{id:'now',name:'2026–2027',active:true,closed:false},{id:'old',name:'2025–2026',active:false,closed:true}];
  assert.deepEqual(sectionClassOptions(classes,sessions,'old').map(x=>x.id),['b']);
  assert.deepEqual(sectionClassOptions(classes,sessions,'',true).map(x=>x.id),['a']);
  assert.equal(sectionClassLabel(sectionClassOptions(classes,sessions,'old')[0]),'Class 1 (C1) — 2025–2026');
  assert.deepEqual(sectionListParams('now','a'),{sessionId:'now',classId:'a'});
  assert.deepEqual(sectionListParams('',''),{});
});

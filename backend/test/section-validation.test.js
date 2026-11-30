import test from 'node:test';
import assert from 'node:assert/strict';
import { definitions, querySchema, updateSchemaFor } from '../src/modules/academics/validation.js';
const classId = '472e43b5-6497-5fa7-a27f-6a1dab177dc2';
const sessionId = '472e43b5-6497-5fa7-a27f-6a1dab177dc3';

test('single letter section names are valid on create and edit, other names remain unchanged', () => {
  const definition = definitions.sections;
  assert.equal(definition.schema.parse({ name: 'A', code: 'A', classId }).name, 'A');
  assert.deepEqual(updateSchemaFor(definition).parse({ name: 'A', capacity: 30 }), { name: 'A', capacity: 30 });
  assert.equal(updateSchemaFor(definition).safeParse({ classId }).success, false);
  assert.equal(updateSchemaFor(definition).safeParse({ name: ' ' }).success, false);
  assert.equal(definitions.subjects.schema.safeParse({ name: 'A', code: 'AA' }).success, false);
});

test('section filters validate UUIDs and reject tenant override', () => {
  assert.equal(querySchema.parse({ classId, sessionId }).sessionId, sessionId);
  assert.equal(querySchema.safeParse({ classId: 'not-a-uuid' }).success, false);
  assert.equal(querySchema.safeParse({ instituteId: classId }).success, false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { academicService } from '../src/modules/academics/services/academic.service.js';
const config = { model: 'academicSection' };
const query = { page: 2, limit: 20, status: 'active', search: 'Class 1', classId: 'class-one', sessionId: 'session-one' };

test('section list filters on actual class and session across the full tenant result before pagination', async () => {
  let listArgs;
  const row = { id: 'section-one', name: 'A', capacity: 30, academicClass: { id: 'class-one', name: 'Class 1', session: { id: 'session-one', name: '2026–2027' } }, _count: { studentEnrollments: 3 } };
  const db = { academicSection: {
    findMany(args) { listArgs = args; return Promise.resolve([row]); },
    count({ where }) { assert.deepEqual(where, listArgs.where); return Promise.resolve(21); },
  }, $transaction: calls => Promise.all(calls) };
  const result = await academicService(db).list('tenant-a', 'sections', config, query);
  assert.equal(listArgs.where.instituteId, 'tenant-a');
  assert.equal(listArgs.where.classId, 'class-one');
  assert.deepEqual(listArgs.where.academicClass, { is: { sessionId: 'session-one' } });
  assert.equal(listArgs.where.active, true);
  assert.equal(listArgs.where.OR[2].academicClass.is.name.contains, 'Class 1');
  assert.equal(listArgs.where.OR[3].academicClass.is.code.mode, 'insensitive');
  assert.equal(listArgs.skip, 20); assert.equal(listArgs.take, 20);
  assert.equal(listArgs.include.academicClass.select.session.select.name, true);
  assert.deepEqual(listArgs.include._count.select.studentEnrollments.where, { instituteId: 'tenant-a', status: 'ACTIVE' });
  assert.deepEqual(listArgs.orderBy, [{ academicClass: { session: { startDate: 'desc' } } }, { academicClass: { name: 'asc' } }, { classId: 'asc' }, { name: 'asc' }, { id: 'asc' }]);
  assert.deepEqual(result, { items: [row], meta: { total: 21, page: 2, limit: 20, totalPages: 2 } });
});

test('section list includes historical sections by default and preserves empty scoped results', async () => {
  const db = { academicSection: {
    findMany({where}) { assert.deepEqual(where, { instituteId: 'tenant-b', classId: 'outside-tenant' }); return Promise.resolve([]); },
    count: () => Promise.resolve(0),
  }, $transaction: calls => Promise.all(calls) };
  const result = await academicService(db).list('tenant-b', 'sections', config, { page: 1, limit: 20, status: 'all', classId: 'outside-tenant' });
  assert.deepEqual(result, { items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 } });
});

test('section-only filters are rejected for other academic resources', async () => {
  const service = academicService({});
  await assert.rejects(service.list('tenant-a', 'subjects', {model: 'academicSubject'}, query), {code: 'INVALID_FILTER'});
  await assert.rejects(service.list('tenant-a', 'classes', {model: 'academicClass'}, {sessionId: 'session'}), {code: 'INVALID_FILTER'});
});

test('category list keeps its original parent projection and sorting', async () => {
  const db = { operationalCategory: {
    findMany(args) {
      assert.equal(args.where.instituteId, 'tenant-a'); assert.equal(args.where.type, 'COURSE');
      assert.deepEqual(args.include, { parent: { select: { id: true, name: true } } });
      assert.deepEqual(args.orderBy, [{name:'asc'}, {id:'asc'}]);
      return Promise.resolve([]);
    }, count: () => Promise.resolve(0),
  }, $transaction: calls => Promise.all(calls) };
  await academicService(db).list('tenant-a', 'categories', {model:'operationalCategory'}, {page:1, limit:20, status:'all', type:'COURSE'});
});

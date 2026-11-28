import test from 'node:test';
import assert from 'node:assert/strict';
import { branchService } from '../src/modules/branches/services/branch.service.js';
import { academicService } from '../src/modules/academics/services/academic.service.js';
import { discoveryService } from '../src/modules/discovery/services/discovery.service.js';
import { notificationService } from '../src/modules/notifications/services/notification.service.js';

const context = { userId: 'actor', instituteId: 'tenant-a', requestId: 'request' };
const academicConfig = { model: 'academicClass' };

test('layered branch writes preserve scope, atomic audit, return value and conflict mapping', async () => {
  const log = [];
  const db = { $transaction: async fn => fn({ branch: { create: async query => { log.push(query); return { id: 'branch', ...query.data }; }, update: async () => { throw Object.assign(Error('missing'), { code: 'P2025' }); } }, auditLog: { create: async query => log.push(query) } }) };
  const service = branchService(db);
  assert.equal((await service.create(context, { name: 'North', code: 'N' })).id, 'branch');
  assert.equal(log[0].data.instituteId, context.instituteId);
  assert.deepEqual(log[1].data, { actorId: 'actor', instituteId: 'tenant-a', action: 'BRANCH_CREATED', entityType: 'Branch', entityId: 'branch', requestId: 'request' });
  await assert.rejects(service.update(context, 'branch-b', { name: 'Changed' }), { code: 'BRANCH_NOT_FOUND' });
  assert.equal(log.length, 2);
});

test('layered branch listing retains search, status, pagination and tenant filter', async () => {
  const query = { page: 2, limit: 5, status: 'active', search: 'north' };
  const db = { branch: { findMany(args) { assert.equal(args.skip, 5); assert.equal(args.take, 5); assert.equal(args.where.instituteId, 'tenant-a'); assert.equal(args.where.active, true); assert.equal(args.where.OR.length, 3); return Promise.resolve([]); }, count({ where }) { assert.equal(where.instituteId, 'tenant-a'); return Promise.resolve(6); } }, $transaction: a => Promise.all(a) };
  assert.deepEqual(await branchService(db).list('tenant-a', query), { items: [], meta: { page: 2, limit: 5, total: 6, totalPages: 2 } });
});

test('academic create still checks mode and session, uses serializable transaction and tenant audit', async () => {
  const log = [];
  const db = { $transaction: async (fn, opts) => { assert.deepEqual(opts, { isolationLevel: 'Serializable' }); return fn({ institute: { findUnique: async ({ where }) => { assert.equal(where.id, 'tenant-a'); return { academicMode: 'SCHOOL', type: { slug: 'school' } }; } }, academicSession: { findFirst: async ({ where }) => { assert.deepEqual(where, { id: 'session', instituteId: 'tenant-a', active: true, closed: false }); return { id: 'session' }; } }, academicClass: { create: async ({ data }) => { log.push(data); return { id: 'class' }; } }, auditLog: { create: async ({ data }) => log.push(data) } }); } };
  const record = await academicService(db).create(context, 'classes', academicConfig, { name: 'Class 5', code: 'C5', sessionId: 'session' });
  assert.equal(record.id, 'class'); assert.equal(log[0].instituteId, 'tenant-a'); assert.equal(log[1].action, 'ACADEMIC_CREATED');
});

test('academic creation refuses mismatched type and missing references before writes', async () => {
  let writes = 0;
  const db = { $transaction: async fn => fn({ institute: { findUnique: async () => ({ academicMode: 'COACHING', type: { slug: 'coaching-centre' } }) }, academicClass: { create: async () => { writes++; } } }) };
  await assert.rejects(academicService(db).create(context, 'classes', academicConfig, { sessionId: 'other' }), { code: 'ACADEMIC_MODE_DENIED' });
  db.$transaction = async fn => fn({ institute: { findUnique: async () => ({ academicMode: 'SCHOOL', type: { slug: 'school' } }) }, academicSession: { findFirst: async () => null }, academicClass: { create: async () => { writes++; } } });
  await assert.rejects(academicService(db).create(context, 'classes', academicConfig, { sessionId: 'other' }), { code: 'INVALID_REFERENCE' });
  assert.equal(writes, 0);
});

test('academic archive refuses active dependencies without changing records', async () => {
  const db = { $transaction: async fn => fn({ academicSection: { count: async ({ where }) => { assert.deepEqual(where, { instituteId: 'tenant-a', classId: 'class', active: true }); return 1; } } }) };
  await assert.rejects(academicService(db).deactivate(context, 'classes', academicConfig, 'class'), { code: 'ACTIVE_DEPENDENCIES' });
});

test('academic subject replacement uses exact tenant and deduplicates subject ids', async () => {
  const calls = [];
  const db = { $transaction: async fn => fn({ academicCourse: { findFirst: async ({ where }) => { assert.equal(where.instituteId, 'tenant-a'); return { id: 'course' }; } }, academicSubject: { count: async ({ where }) => { assert.deepEqual(where, { instituteId: 'tenant-a', active: true, id: { in: ['subject'] } }); return 1; } }, courseSubject: { deleteMany: async ({ where }) => calls.push(where), createMany: async ({ data }) => calls.push(data) }, auditLog: { create: async ({ data }) => calls.push(data) } }) };
  await academicService(db).assignSubjects(context, 'courses', 'academicCourse', 'courseSubject', 'courseId', 'course', ['subject', 'subject']);
  assert.deepEqual(calls[0], { instituteId: 'tenant-a', courseId: 'course' });
  assert.deepEqual(calls[1], [{ instituteId: 'tenant-a', courseId: 'course', subjectId: 'subject' }]); assert.equal(calls[2].action, 'SUBJECT_ASSIGNMENTS_UPDATED');
});

test('public discovery lists only active published institutions and keeps private keys out', async () => {
  const db = { institute: { findMany(args) { assert.equal(args.where.AND[0].approved, true); assert.equal(args.where.AND[0].published, true); assert.equal(args.where.AND[0].type.active, true); assert.equal(args.where.AND[1].OR[0].name.contains, 'Horizon'); assert.equal(args.select.mediaKey, undefined); return Promise.resolve([{ name: 'Horizon', sections: [] }]); }, count: () => Promise.resolve(1), findFirst: async args => { assert.equal(args.where.AND[0].published, true); return { name: 'Horizon', mediaKey: 'private', academicHierarchy: { template: { definition: { engine: 'SPECIALIZED' } } } }; } }, $transaction: a => Promise.all(a) };
  const service = discoveryService(db, {});
  assert.deepEqual(await service.list({ q: 'Horizon', page: 1, limit: 12, sort: 'recent' }), { data: [{ name: 'Horizon', coverImage: null }], meta: { page: 1, limit: 12, total: 1 } });
  assert.deepEqual(await service.profile('horizon'), { name: 'Horizon', hasLogo: true, specializedAcademics: true });
});

test('discovery logo cannot download unavailable or wrong-type files', async () => {
  let downloads = 0;
  const db = { institute: { findFirst: async () => null } };
  const service = discoveryService(db, { download: async () => { downloads++; return { format: 'pdf' }; } });
  await assert.rejects(service.logo('hidden'), { code: 'NOT_FOUND' });
  assert.equal(downloads, 0);
  db.institute.findFirst = async () => ({ id: 'institute', mediaKey: 'private' });
  await assert.rejects(service.logo('visible'), { code: 'NOT_FOUND' }); assert.equal(downloads, 1);
});

test('notification service keeps repeatable reads and refuses forged read receipts', async () => {
  let writes = 0;
  const db = { $transaction: async (fn, opts) => { assert.deepEqual(opts, { isolationLevel: 'RepeatableRead', timeout: 12000 }); return fn({ institute: { findMany: async () => [] }, instituteSubscription: { findMany: async () => [] }, portalNotificationRead: { createMany: async () => { writes++; } } }); } };
  const service = notificationService(db, { platform: true });
  const user = { id: 'platform-user', platformRole: 'SUPER_ADMIN' };
  const data = await service.markRead(user, undefined, ['forged']);
  assert.deepEqual(data, { items: [], truncated: false, unread: 0, attention: 0 }); assert.equal(writes, 0);
  await assert.rejects(service.list({ id: 'student', platformRole: 'USER' }, undefined), /Platform access required/);
});

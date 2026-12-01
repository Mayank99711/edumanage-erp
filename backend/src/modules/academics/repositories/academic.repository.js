// The model and mapping names below come from the server-owned resource definitions,
// never from an arbitrary client-supplied Prisma model name.
export function findActive(db, model, instituteId, id, extra = {}) {
  return db[model].findFirst({ where: { id, instituteId, active: true, ...extra } });
}
export function countRelated(db, model, instituteId, field, recordId, activeOnly) {
  return db[model].count({ where: { instituteId, [field]: recordId, ...(activeOnly ? { active: true } : {}) } });
}
export function auditAcademic(tx, context, action, entityType, entityId) {
  return tx.auditLog.create({ data: { actorId: context.userId, instituteId: context.instituteId, action, entityType, entityId, requestId: context.requestId } });
}
export function academicRepository(db) {
  return {
    list(model, resource, where, query) {
      const sections = resource === 'sections';
      const include = sections ? {
        academicClass: { select: { id: true, name: true, code: true, sessionId: true,
          session: { select: { id: true, name: true, code: true, active: true, closed: true } },
        } },
        _count: { select: { studentEnrollments: { where: { instituteId: where.instituteId, status: 'ACTIVE' } } } },
      } : resource === 'categories' ? { parent: { select: { id: true, name: true } } } : undefined;
      const orderBy = sections ? [
        { academicClass: { session: { startDate: 'desc' } } },
        { academicClass: { name: 'asc' } }, { classId: 'asc' }, { name: 'asc' }, { id: 'asc' },
      ] : [{ name: 'asc' }, { id: 'asc' }];
      return db.$transaction([
        db[model].findMany({ where, ...(include ? { include } : {}), orderBy, skip: (query.page - 1) * query.limit, take: query.limit }),
        db[model].count({ where }),
      ]);
    },
    create(tx, model, instituteId, input) {
      return tx[model].create({ data: { ...input, instituteId } });
    },
    findActive,
    update(tx, model, instituteId, id, input) {
      return tx[model].update({ where: { id, instituteId }, data: input });
    },
    countOutsideBatches(tx, instituteId, sessionId, startDate, endDate) {
      return tx.courseBatch.count({ where: { instituteId, sessionId, OR: [{ startDate: { lt: startDate } }, { endDate: { gt: endDate } }] } });
    },
    deactivate(tx, model, instituteId, id) {
      return tx[model].updateMany({ where: { id, instituteId, active: true }, data: { active: false } });
    },
    activate(tx, model, instituteId, id) {
      return tx[model].updateMany({ where: { id, instituteId, active: false }, data: { active: true } });
    },
    closeSession(tx, instituteId, id) {
      return tx.academicSession.updateMany({ where: { id, instituteId, active: true, closed: false }, data: { closed: true, active: false } });
    },
    find(dbClient, model, instituteId, id) {
      return dbClient[model].findFirst({ where: { id, instituteId } });
    },
    subjects(mapping, instituteId, field, id) {
      return db[mapping].findMany({ where: { instituteId, [field]: id }, include: { subject: true } });
    },
    countSubjects(tx, instituteId, ids) {
      return tx.academicSubject.count({ where: { instituteId, active: true, id: { in: ids } } });
    },
    async replaceSubjects(tx, mapping, instituteId, field, recordId, ids) {
      await tx[mapping].deleteMany({ where: { instituteId, [field]: recordId } });
      if (ids.length) await tx[mapping].createMany({ data: ids.map(subjectId => ({ instituteId, [field]: recordId, subjectId })) });
    },
  };
}

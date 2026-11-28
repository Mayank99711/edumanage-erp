// Persistence only. All branch identity queries carry the institution scope.
export function branchRepository(db) {
  return {
    list(where, { page, limit }) {
      return db.$transaction([
        db.branch.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        db.branch.count({ where }),
      ]);
    },
    get(instituteId, id) {
      return db.branch.findUnique({ where: { id_instituteId: { id, instituteId } } });
    },
    create(tx, instituteId, input) {
      return tx.branch.create({ data: { ...input, instituteId } });
    },
    update(tx, instituteId, id, data) {
      return tx.branch.update({ where: { id_instituteId: { id, instituteId } }, data });
    },
    audit(tx, context, action, branchId) {
      return tx.auditLog.create({
        data: {
          actorId: context.userId,
          instituteId: context.instituteId,
          action,
          entityType: 'Branch',
          entityId: branchId,
          requestId: context.requestId,
        },
      });
    },
  };
}

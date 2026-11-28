// Read receipts are independent from the business approval state.
export function findReadReceipts(db, userId, scope, keys) {
  return keys.length ? db.portalNotificationRead.findMany({
    where: { userId, scope, key: { in: keys } },
    select: { key: true, readAt: true },
  }) : Promise.resolve([]);
}

export function createReadReceipts(db, userId, scope, keys) {
  return keys.length ? db.portalNotificationRead.createMany({
    data: keys.map(key => ({ userId, scope, key })),
    skipDuplicates: true,
  }) : Promise.resolve();
}

export function findNotificationSource(db, model, where, select, orderField, limit) {
  return db[model].findMany({
    where,
    select: { id: true, ...select },
    orderBy: [{ [orderField]: 'desc' }, { id: 'desc' }],
    take: limit + 1,
  });
}

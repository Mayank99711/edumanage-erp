import { buildPlatformFeed, buildTenantFeed, notificationScope, attachReadState, markVisibleRead } from '../feed.js';

export function notificationService(db, { platform = false } = {}) {
  const get = (tx, user, tenant) => platform ? buildPlatformFeed(tx, user) : buildTenantFeed(tx, tenant, user);
  const transaction = fn => db.$transaction(fn, { isolationLevel: 'RepeatableRead', timeout: 12000 });
  return {
    list(user, tenant) {
      return transaction(async tx => attachReadState(tx, user.id, notificationScope(tenant), await get(tx, user, tenant)));
    },
    markRead(user, tenant, keys) {
      return transaction(async tx => {
        const feed = await get(tx, user, tenant);
        const scope = notificationScope(tenant);
        await markVisibleRead(tx, user.id, scope, feed, keys);
        return attachReadState(tx, user.id, scope, feed);
      });
    },
  };
}

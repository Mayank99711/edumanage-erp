import { Router } from 'express';
import { requireAuth, requireTenantMembership, requirePlatformRole } from '../access/authorization.js';
import { notificationService } from './services/notification.service.js';
import { notificationController } from './controllers/notification.controller.js';

export function notificationRoutes(db, { platform = false } = {}) {
  const router = Router({ mergeParams: true });
  router.use(requireAuth(db), platform ? requirePlatformRole('SUPER_ADMIN') : requireTenantMembership(db));
  router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  const controller = notificationController(notificationService(db, { platform }));
  router.get('/', controller.list);
  router.post('/read', controller.markRead);
  return router;
}

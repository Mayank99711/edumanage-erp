import { Router } from 'express';
import { requireAuth, requireTenantMembership, requireTenantRole } from '../access/authorization.js';
import { employeeWorkspaceController } from './controllers/employee-workspace.controller.js';
import { employeeWorkspaceService } from './services/employee-workspace.service.js';

export function employeeWorkspaceRoutes(db) {
  const router = Router({ mergeParams: true });
  const controller = employeeWorkspaceController(employeeWorkspaceService(db));
  router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.use(requireAuth(db), requireTenantMembership(db), requireTenantRole('EMPLOYEE'));
  router.get('/', controller.profile);
  return router;
}

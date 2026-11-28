import { Router } from 'express';
import { requireAuth, requireTenantMembership } from '../access/authorization.js';
import { studentPortalController } from './controllers/student-portal.controller.js';
import { studentPortalService } from './services/student-portal.service.js';

export function studentPortalRoutes(db) {
  const router = Router({ mergeParams: true });
  const controller = studentPortalController(studentPortalService(db));
  router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.use(requireAuth(db));
  router.use(requireTenantMembership(db));
  router.use(controller.assertAccess);
  router.get('/profile', controller.profile);
  router.get('/academic-students', controller.academicStudents);
  router.get('/enrollments', controller.enrollments);
  router.get('/history', controller.history);
  router.get('/history/:id/academic-summary', controller.historySummary);
  router.get('/enrollments/:id', controller.enrollment);
  router.get('/enrollments/:id/academic-summary', controller.enrollmentSummary);
  return router;
}

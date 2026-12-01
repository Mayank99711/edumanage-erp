import { Router } from 'express';
import { HttpError } from '../../shared/errors.js';
import { requireAuth, requireTenantMembership, requireTenantRole } from '../access/authorization.js';
import { requirePermission } from '../access/permissions.js';
import { institutionPolicy, assertAcademicResource } from '../platform/institution-policy.js';
import { definitions } from './validation.js';
import { academicController } from './controllers/academic.controller.js';
import { academicService } from './services/academic.service.js';

const wrap = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(next);

export function academicRoutes(db, origin) {
  const router = Router({ mergeParams: true });

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)
        && req.get("origin") !== origin) {
      return next(new HttpError(403, "INVALID_ORIGIN",
        "Request origin is not allowed"));
    }

    next();
  });

  router.use(requireAuth(db));
  router.use(requireTenantMembership(db));
  router.use(requireTenantRole("INSTITUTE_ADMIN"));
  router.use(async (req,res,next)=>{
    try { if(!['GET','HEAD','OPTIONS','DELETE'].includes(req.method)){
      const resource=req.path.split('/')[1];
      if(['classes','sections','courses','batches'].includes(resource)){
        const policy=await institutionPolicy(db,req.tenant.instituteId);
        assertAcademicResource(policy.academicMode,resource);
      }
    } next(); }catch(e){next(e);}
  });

  const controller = academicController(academicService(db));
  for (const [resource, config] of Object.entries(definitions)) {
    const permission = config.permission || resource;
    const path = `/${resource}`;
    const handlers = controller.resource(resource, config);
    router.get(path, requirePermission(db, `${permission}.view`), wrap(handlers.list));
    router.post(path, requirePermission(db, `${permission}.create`), wrap(handlers.create));
    router.patch(`${path}/:id`, requirePermission(db, `${permission}.update`), wrap(handlers.update));
    if (resource !== 'academic-sessions') {
      router.post(`${path}/:id/activate`, requirePermission(db, `${permission}.update`), wrap(handlers.activate));
      router.delete(`${path}/:id`, requirePermission(db, `${permission}.delete`), wrap(handlers.deactivate));
    }
  }
  router.post('/academic-sessions/:id/close', requirePermission(db, 'academic_sessions.close'), wrap(controller.closeSession));
  for (const [resource, model, mapping, field] of [
    ['classes', 'academicClass', 'classSubject', 'classId'],
    ['courses', 'academicCourse', 'courseSubject', 'courseId'],
  ]) {
    const handlers = controller.subjects(resource, model, mapping, field);
    router.get(`/${resource}/:id/subjects`, requirePermission(db, `${resource}.view`), wrap(handlers.list));
    router.put(`/${resource}/:id/subjects`, requirePermission(db, `${resource}.update`), wrap(handlers.assign));
  }

  router.use((error, req, res, next) => {
    if (error.code === "P2002") {
      return next(new HttpError(409, "DUPLICATE_RECORD",
        "Record already exists"));
    }

    if (error.code === "P2034") {
      return next(new HttpError(409, "ACADEMIC_CONFLICT",
        "Academic records changed concurrently. Refresh and try again"));
    }

    if (error.code === "P2025") {
      return next(new HttpError(404, "NOT_FOUND",
        "Record not found"));
    }

    next(error);
  });

  return router;
}

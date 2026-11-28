import { enrollmentId, enrollmentQuery } from '../validation.js';

export function studentPortalController(service) {
  const wrap = handler => (req, res, next) => Promise.resolve().then(() => handler(req, res)).catch(next);
  return {
    async assertAccess(req, res, next) {
      try { await service.assertAccess(req.tenant, req.user.id); next(); }
      catch (error) { next(error); }
    },
    profile: wrap(async (req, res) => res.json({ data: await service.profile(req.tenant, req.user.id) })),
    academicStudents: wrap(async (req, res) => res.json({ items: await service.academicStudents(req.tenant, req.user.id) })),
    enrollments: wrap(async (req, res) => res.json(await service.list(req.tenant, req.user.id, 'ACTIVE', enrollmentQuery(req.query)))),
    history: wrap(async (req, res) => res.json(await service.list(req.tenant, req.user.id, 'COMPLETED', enrollmentQuery(req.query, true)))),
    historySummary: wrap(async (req, res) => res.json({ data: await service.summary(req.tenant, req.user.id, enrollmentId(req.params.id), true) })),
    enrollment: wrap(async (req, res) => res.json({ data: await service.enrollment(req.tenant, req.user.id, enrollmentId(req.params.id)) })),
    enrollmentSummary: wrap(async (req, res) => res.json({ data: await service.summary(req.tenant, req.user.id, enrollmentId(req.params.id)) }))
  };
}

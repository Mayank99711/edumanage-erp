export function employeeWorkspaceController(service) {
  return {
    async profile(req, res, next) {
      try { res.json({ data: await service.profile(req.tenant, req.user) }); }
      catch (error) { next(error); }
    }
  };
}

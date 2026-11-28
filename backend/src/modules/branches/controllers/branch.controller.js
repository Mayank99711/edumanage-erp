import { branchSchema, updateBranchSchema, branchQuerySchema, validate } from '../validation.js';

const context = req => ({ userId: req.user.id, instituteId: req.tenant.instituteId, requestId: req.id });

export function branchController(service) {
  return {
    async list(req, res) {
      res.json(await service.list(req.tenant.instituteId, validate(branchQuerySchema, req.query)));
    },
    async get(req, res) {
      res.json({ data: await service.get(req.tenant.instituteId, req.params.id) });
    },
    async create(req, res) {
      const input = validate(branchSchema, req.body);
      const data = await service.create(context(req), input);
      res.status(201).json({ data });
    },
    async update(req, res) {
      const input = validate(updateBranchSchema, req.body);
      res.json({ data: await service.update(context(req), req.params.id, input) });
    },
    async deactivate(req, res) {
      const data = await service.deactivate(context(req), req.params.id);
      res.json({ message: 'Branch deactivated successfully', data });
    },
  };
}

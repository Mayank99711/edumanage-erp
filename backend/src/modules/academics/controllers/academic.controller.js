import { randomBytes } from 'node:crypto';
import { id, parse, querySchema, updateSchemaFor, subjectAssignmentSchema } from '../validation.js';

const prefixes = { categories: 'CAT', 'academic-sessions': 'SES', classes: 'CLS', sections: 'SEC', subjects: 'SUB', courses: 'CRS', batches: 'BTH' };
const context = req => ({ userId: req.user.id, instituteId: req.tenant.instituteId, requestId: req.id });

export function academicController(service) {
  return {
    resource(resource, config) {
      const updateSchema = updateSchemaFor(config);
      return {
        async list(req, res) {
          res.json(await service.list(req.tenant.instituteId, resource, config, parse(querySchema, req.query)));
        },
        async create(req, res) {
          const input = parse(config.schema, { ...req.body, code: req.body?.code === undefined ? `${prefixes[resource]}-${randomBytes(8).toString('hex').toUpperCase()}` : req.body.code });
          const data = await service.create(context(req), resource, config, input);
      res.status(201).json({ data });
        },
        async update(req, res) {
          const recordId = parse(id, req.params.id);
          const input = parse(updateSchema, req.body);
          res.json({ data: await service.update(context(req), resource, config, recordId, input) });
        },
        async activate(req, res) {
          await service.activate(context(req), resource, config, parse(id, req.params.id));
          res.json({ message: 'Record activated' });
        },
        async deactivate(req, res) {
          await service.deactivate(context(req), resource, config, parse(id, req.params.id));
          res.json({ message: 'Record deactivated' });
        },
      };
    },
    async closeSession(req, res) {
      await service.closeSession(context(req), parse(id, req.params.id));
      res.json({ message: 'Academic session closed' });
    },
    subjects(resource, model, mapping, field) {
      return {
        async list(req, res) {
          const items = await service.listSubjects(req.tenant.instituteId, model, mapping, field, parse(id, req.params.id));
          res.json({ items });
        },
        async assign(req, res) {
          const recordId = parse(id, req.params.id);
          const { subjectIds } = parse(subjectAssignmentSchema, req.body);
          await service.assignSubjects(context(req), resource, model, mapping, field, recordId, subjectIds);
          res.json({ message: 'Subjects assigned' });
        },
      };
    },
  };
}

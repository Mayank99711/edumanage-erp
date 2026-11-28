import { HttpError } from '../../../shared/errors.js';
import { notificationReadSchema } from '../validation.js';

export function notificationController(service) {
  return {
    async list(req, res) {
      res.json({ data: await service.list(req.user, req.tenant) });
    },
    async markRead(req, res) {
      const parsed = notificationReadSchema.safeParse(req.body);
      if (!parsed.success) throw new HttpError(400, 'VALIDATION_ERROR', 'Select valid notifications');
      res.json({ data: await service.markRead(req.user, req.tenant, parsed.data.keys) });
    },
  };
}

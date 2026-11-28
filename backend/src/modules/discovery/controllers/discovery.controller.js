import { HttpError } from '../../../shared/errors.js';
import { discoveryQuerySchema } from '../validation.js';

export function discoveryController(service) {
  return {
    async taxonomy(req, res) { res.json({ data: await service.taxonomy() }); },
    async list(req, res) {
      res.set('Cache-Control', 'no-store');
      const parsed = discoveryQuerySchema.safeParse(req.query);
      if (!parsed.success) throw new HttpError(400, 'INVALID_QUERY', 'Invalid search parameters');
      res.json(await service.list(parsed.data));
    },
    async logo(req, res) {
      const result = await service.logo(req.params.slug);
      res.set('Cache-Control', 'no-store');
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');
      res.type(result.format === 'jpg' ? 'image/jpeg' : 'image/png').send(result.bytes);
    },
    async profile(req, res) {
      res.set('Cache-Control', 'no-store');
      res.json({ data: await service.profile(req.params.slug) });
    },
  };
}

import { publishedCover } from '../../institute-admin/website-image-policy.js';
import { HttpError } from '../../../shared/errors.js';
import { discoveryRepository } from '../repositories/discovery.repository.js';

export function discoveryService(db, storage) {
  const repository = discoveryRepository(db);
  return {
    taxonomy: () => repository.taxonomy(),
    async list(query) {
      const { q, location, type, category, page, limit, sort, featured } = query;
      const filters = [];
      if (q) filters.push({ OR: [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }] });
      if (location) filters.push({ location: { contains: location, mode: 'insensitive' } });
      if (type) filters.push({ type: { slug: type } });
      if (category) filters.push({ category: { OR: [{ slug: category }, { parent: { slug: category } }] } });
      if (featured === 'true') filters.push({ featured: true });
      const [data, total] = await repository.list(filters, { page, limit, sort });
      return { data: data.map(({ sections, ...row }) => ({ ...row, coverImage: publishedCover(sections) })), meta: { page, limit, total } };
    },
    async logo(slug) {
      const row = await repository.logo(slug);
      if (!row?.mediaKey) throw new HttpError(404, 'NOT_FOUND', 'Logo not found');
      const result = await storage.download({ instituteId: row.id, kind: 'institute', recordId: row.id, key: row.mediaKey });
      if (!['jpg', 'png'].includes(result.format)) throw new HttpError(404, 'NOT_FOUND', 'Logo not found');
      return result;
    },
    async profile(slug) {
      const data = await repository.profile(slug);
      if (!data) throw new HttpError(404, 'NOT_FOUND', 'Institute not found');
      const { mediaKey, academicHierarchy, ...profile } = data;
      return { ...profile, hasLogo: !!mediaKey, specializedAcademics: academicHierarchy?.template?.definition?.engine === 'SPECIALIZED' };
    },
  };
}

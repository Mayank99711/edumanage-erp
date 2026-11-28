import { HttpError } from '../../../shared/errors.js';
import { branchRepository } from '../repositories/branch.repository.js';

function handleError(error) {
  if (error.code === 'P2002') throw new HttpError(409, 'BRANCH_CODE_EXISTS', 'Branch code already exists in this institution');
  if (error.code === 'P2025') throw new HttpError(404, 'BRANCH_NOT_FOUND', 'Branch not found');
  throw error;
}

export function branchService(db) {
  const repository = branchRepository(db);
  async function mutate(context, action, operation) {
    try {
      return await db.$transaction(async tx => {
        const branch = await operation(tx);
        await repository.audit(tx, context, action, branch.id);
        return branch;
      });
    } catch (error) { handleError(error); }
  }
  return {
    async list(instituteId, query) {
      const where = { instituteId };
      if (query.status !== 'all') where.active = query.status === 'active';
      if (query.search) where.OR = ['name', 'code', 'city'].map(field => ({ [field]: { contains: query.search, mode: 'insensitive' } }));
      const [items, total] = await repository.list(where, query);
      return { items, meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
    },
    async get(instituteId, id) {
      const branch = await repository.get(instituteId, id);
      if (!branch) throw new HttpError(404, 'BRANCH_NOT_FOUND', 'Branch not found');
      return branch;
    },
    create(context, input) {
      return mutate(context, 'BRANCH_CREATED', tx => repository.create(tx, context.instituteId, input));
    },
    update(context, id, input) {
      return mutate(context, 'BRANCH_UPDATED', tx => repository.update(tx, context.instituteId, id, input));
    },
    deactivate(context, id) {
      return mutate(context, 'BRANCH_DEACTIVATED', tx => repository.update(tx, context.instituteId, id, { active: false }));
    },
  };
}

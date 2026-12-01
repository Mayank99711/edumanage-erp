import { HttpError } from '../../../shared/errors.js';
import { institutionPolicy, assertAcademicResource } from '../../platform/institution-policy.js';
import { newAdmissionMode } from '../../admissions/intake.js';
import { academicRepository, auditAcademic } from '../repositories/academic.repository.js';
import { parent, validateReferences, checkDependencies } from '../policy.js';

export function academicService(db) {
  const repository = academicRepository(db);
  return {
    async list(instituteId, resource, config, query) {
      if (query.type && resource !== 'categories') throw new HttpError(400, 'INVALID_FILTER', 'Module filter applies to categories only');
      if ((query.classId || query.sessionId) && resource !== 'sections') {
        throw new HttpError(400, 'INVALID_FILTER', 'Class and session filters apply to sections only');
      }
      const contains = { contains: query.search, mode: 'insensitive' };
      const sections = resource === 'sections';
      const where = { instituteId,
        ...(query.type ? { type: query.type } : {}),
        ...(query.status !== 'all' ? { active: query.status === 'active' } : {}),
        ...(sections && query.classId ? { classId: query.classId } : {}),
        ...(sections && query.sessionId ? { academicClass: { is: { sessionId: query.sessionId } } } : {}),
        ...(query.search ? { OR: [
          { name: contains }, { code: contains },
          ...(sections ? [
            { academicClass: { is: { name: contains } } },
            { academicClass: { is: { code: contains } } },
          ] : []),
        ] } : {}),
      };
      const [items, total] = await repository.list(config.model, resource, where, query);
      return { items, meta: { total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) } };
    },
    create(context, resource, config, input) {
      const { instituteId } = context;
      return db.$transaction(async tx => {
        const policy = await institutionPolicy(tx, instituteId);
        if (['classes', 'sections', 'courses', 'batches'].includes(resource)) assertAcademicResource(newAdmissionMode(policy), resource);
        await validateReferences(tx, resource, instituteId, input);
        const record = await repository.create(tx, config.model, instituteId, input);
        await auditAcademic(tx, context, 'ACADEMIC_CREATED', config.model, record.id);
        return record;
      }, { isolationLevel: 'Serializable' });
    },
    update(context, resource, config, recordId, input) {
      const { instituteId } = context;
      return db.$transaction(async tx => {
        const existing = await repository.findActive(tx, config.model, instituteId, recordId);
        if (!existing || existing.closed) throw new HttpError(404, 'NOT_FOUND', 'Editable record not found');
        await validateReferences(tx, resource, instituteId, { ...existing, ...input });
        if (resource === 'academic-sessions') {
          const outside = await repository.countOutsideBatches(tx, instituteId, recordId, input.startDate || existing.startDate, input.endDate || existing.endDate);
          if (outside) throw new HttpError(409, 'BATCH_DATE_CONFLICT', 'Existing batches fall outside the new dates');
        }
        const record = await repository.update(tx, config.model, instituteId, recordId, input);
        await auditAcademic(tx, context, 'ACADEMIC_UPDATED', config.model, recordId);
        return record;
      });
    },
    deactivate(context, resource, config, recordId) {
      const { instituteId } = context;
      return db.$transaction(async tx => {
        await checkDependencies(tx, resource, instituteId, recordId);
        const result = await repository.deactivate(tx, config.model, instituteId, recordId);
        if (!result.count) throw new HttpError(404, 'NOT_FOUND', 'Active record not found');
        await auditAcademic(tx, context, 'ACADEMIC_DEACTIVATED', config.model, recordId);
      }, { isolationLevel: 'Serializable' });
    },
    activate(context, resource, config, recordId) {
      const { instituteId } = context;
      return db.$transaction(async tx => {
        if (!['categories', 'classes', 'sections', 'subjects', 'courses', 'batches'].includes(resource)) {
          throw new HttpError(400, 'ACTIVATION_NOT_SUPPORTED', 'This academic resource cannot be reactivated');
        }
        const existing = await repository.find(tx, config.model, instituteId, recordId);
        if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Record not found');
        if (existing.active) throw new HttpError(409, 'ALREADY_ACTIVE', 'Record is already active. Refresh and try again.');
        if (['classes', 'sections', 'courses', 'batches'].includes(resource)) {
          const policy = await institutionPolicy(tx, instituteId);
          assertAcademicResource(newAdmissionMode(policy), resource);
        }
        await validateReferences(tx, resource, instituteId, existing);
        const result = await repository.activate(tx, config.model, instituteId, recordId);
        if (!result.count) throw new HttpError(409, 'ACTIVATION_CONFLICT', 'Record changed. Refresh and try again.');
        await auditAcademic(tx, context, 'ACADEMIC_REACTIVATED', config.model, recordId);
      }, { isolationLevel: 'Serializable' });
    },
    closeSession(context, recordId) {
      const { instituteId } = context;
      return db.$transaction(async tx => {
        await checkDependencies(tx, 'academic-sessions', instituteId, recordId);
        const result = await repository.closeSession(tx, instituteId, recordId);
        if (!result.count) throw new HttpError(404, 'NOT_FOUND', 'Open session not found');
        await auditAcademic(tx, context, 'SESSION_CLOSED', 'AcademicSession', recordId);
      }, { isolationLevel: 'Serializable' });
    },
    async listSubjects(instituteId, model, mapping, field, recordId) {
      const record = await repository.find(db, model, instituteId, recordId);
      if (!record) throw new HttpError(404, 'NOT_FOUND', 'Record not found');
      return repository.subjects(mapping, instituteId, field, recordId);
    },
    assignSubjects(context, resource, model, mapping, field, recordId, subjectIds) {
      const { instituteId } = context;
      const ids = [...new Set(subjectIds)];
      return db.$transaction(async tx => {
        const record = await parent(tx, model, instituteId, recordId);
        if (resource === 'classes') await parent(tx, 'academicSession', instituteId, record.sessionId, { closed: false });
        const count = await repository.countSubjects(tx, instituteId, ids);
        if (count !== ids.length) throw new HttpError(400, 'INVALID_SUBJECTS', 'One or more subjects are unavailable');
        await repository.replaceSubjects(tx, mapping, instituteId, field, recordId, ids);
        await auditAcademic(tx, context, 'SUBJECT_ASSIGNMENTS_UPDATED', model, recordId);
      });
    },
  };
}

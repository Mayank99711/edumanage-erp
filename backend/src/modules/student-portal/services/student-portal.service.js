import { HttpError } from '../../../shared/errors.js';
import { institutionPolicy } from '../../platform/institution-policy.js';
import { newAdmissionMode } from '../../admissions/intake.js';
import { enrollmentScope } from '../../media/portal-policy.js';
import { completedEnrollmentScope, academicHistoryScope, academicStudentsScope } from '../history-policy.js';
import { studentPortalRepository } from '../repositories/student-portal.repository.js';

function safeEnrollment({ mediaKey, course, ...item }) {
  const { mediaKey: cover, ...safeCourse } = course || {};
  return { ...item, course: course ? { ...safeCourse, hasImage: !!cover } : null, hasImage: !!mediaKey };
}
function withAcademicMode(item, mode) {
  const kind = item.collegeSemester ? 'COLLEGE' : item.academicClass ? 'SCHOOL' : item.course ? 'COACHING' : null;
  return { ...safeEnrollment(item), legacyProgram: !!(mode && kind && mode !== kind && mode !== 'HYBRID') };
}
async function historyMode(db, instituteId) {
  const policy = await institutionPolicy(db, instituteId);
  try { return newAdmissionMode(policy); }
  catch (error) { if (error.code === 'ACADEMIC_MODE_REQUIRED') return null; throw error; }
}

export function studentPortalService(db) {
  const repository = studentPortalRepository(db);
  const scope = (tenant, userId) => enrollmentScope(tenant, userId);
  return {
    async assertAccess(tenant, userId) {
      const user = await repository.accountStatus(userId);
      if (!user || user.status !== 'ACTIVE' || !user.emailVerifiedAt) {
        throw new HttpError(403, 'VERIFICATION_REQUIRED', 'Verified active account required');
      }
      scope(tenant, userId);
    },
    async profile(tenant, userId) {
      const where = scope(tenant, userId);
      const user = await repository.account(userId);
      const profile = await repository.profile(tenant.role, userId);
      const institute = await repository.institute(tenant.instituteId);
      const photo = tenant.role === 'STUDENT' ? await repository.photoEnrollment(where) : null;
      return { institute: { name: institute?.name, hasImage: !!institute?.mediaKey }, photoEnrollmentId: photo?.id || null, user, profile, role: tenant.role, instituteId: tenant.instituteId };
    },
    academicStudents(tenant, userId) {
      return repository.academicStudents(academicStudentsScope(tenant, userId));
    },
    async list(tenant, userId, status, { page, limit, studentId }) {
      const where = academicHistoryScope(tenant, userId, status, studentId);
      const [items, total] = await repository.list(where, page, limit);
      const mode = await historyMode(db, tenant.instituteId);
      return { items: items.map(item => withAcademicMode(item, mode)), meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    },
    async enrollment(tenant, userId, id) {
      const data = await repository.enrollment(scope(tenant, userId), id);
      if (!data) throw new HttpError(404, 'NOT_FOUND', 'Enrollment not found');
      return safeEnrollment(data);
    },
    summary(tenant, userId, id, completed = false) {
      return repository.summary(completed ? completedEnrollmentScope(tenant, userId) : scope(tenant, userId), id);
    }
  };
}

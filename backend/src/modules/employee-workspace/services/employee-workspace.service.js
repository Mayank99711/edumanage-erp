import { HttpError } from '../../../shared/errors.js';
import { employeeWorkspaceRepository } from '../repositories/employee-workspace.repository.js';

export function employeeWorkspaceService(db) {
  const repository = employeeWorkspaceRepository(db);
  return {
    async profile(tenant, user) {
      const { instituteId, membershipId } = tenant || {};
      if (!instituteId || !membershipId || !user?.id || tenant.role !== 'EMPLOYEE') {
        throw new HttpError(403, 'EMPLOYEE_ACCESS_DENIED', 'Active employee and role required');
      }
      const employee = await repository.findActive(instituteId, membershipId, user.id);
      if (!employee || !employee.membership.assignedRoles.length) {
        throw new HttpError(403, 'EMPLOYEE_ACCESS_DENIED', 'Active employee and role required');
      }
      const { membership, mediaKey, ...profile } = employee;
      const roles = membership.assignedRoles.map(a => a.role.name);
      const permissions = [...new Set(membership.assignedRoles.flatMap(a => a.role.permissions.map(p => p.permission.code)))].sort();
      return { profile: { ...profile, hasImage: !!mediaKey }, institute: { name: membership.institute.name, hasImage: !!membership.institute.mediaKey }, roles, permissions, user: { fullName: user.fullName, email: user.email } };
    }
  };
}

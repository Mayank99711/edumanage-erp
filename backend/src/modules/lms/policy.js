import { HttpError } from "../../shared/errors.js";

// Courses belong to the institute, not a branch. Employees require an explicit
// course assignment in addition to granular LMS permissions.
export function courseScope(tenant, userId) {
  if (!tenant?.instituteId || !userId) throw new HttpError(403, "TENANT_ACCESS_DENIED", "Institution access denied");
  const base = { instituteId: tenant.instituteId, active: true };
  if (tenant.role === "INSTITUTE_ADMIN") return base;
  if (["EMPLOYEE", "TEACHER"].includes(tenant.role)) return { ...base, instructors: { some: { instituteId: tenant.instituteId, employee: { instituteId: tenant.instituteId, active: true, membershipId: tenant.membershipId, membership: { userId, status: "ACTIVE" }, OR: [{ branchId: null }, { branch: { active: true } }] } } } };
  if (tenant.role === "STUDENT") return { ...base, studentEnrollments: { some: { instituteId: tenant.instituteId, status: "ACTIVE", student: { userId } } } };
  throw new HttpError(403, "FORBIDDEN", "Course access is not available for this role");
}
export function isStaff(tenant) { return ["EMPLOYEE", "TEACHER", "INSTITUTE_ADMIN"].includes(tenant?.role); }
export function materialReady(material) {
  if (material.type === "TEXT") return Boolean(material.textContent?.trim());
  if (material.type === "LINK") return Boolean(material.externalUrl);
  return ["PDF", "VIDEO"].includes(material.type) && Boolean(material.fileKey && material.fileSize > 0);
}
export function safeResourceUrl(value) {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
}
export function validFile(type, bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 12) return false;
  return type === "PDF" ? bytes.subarray(0, 5).toString() === "%PDF-" : type === "VIDEO" && bytes.subarray(4, 8).toString() === "ftyp";
}

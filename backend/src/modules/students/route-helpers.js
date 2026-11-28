import { HttpError } from "../../shared/errors.js";

export const wrap = fn => (req, res, next) =>
  Promise.resolve().then(() => fn(req, res)).catch(next);

export const safeUser = {
  id: true,
  fullName: true,
  email: true,
  status: true,
  emailVerifiedAt: true
};

export const studentInclude = {
  student: {
    include: {
      user: { select: safeUser }
    }
  },
  session: true,
  academicClass: true,
  section: true,
  course: true,
  collegeSemester: {include:{degree:true}},
  batch: true
};

export const guardianInclude = {
  guardian: {
    include: {
      user: { select: safeUser }
    }
  }
};

export async function enrollment(tx, instituteId, enrollmentId) {
  const record = await tx.studentEnrollment.findFirst({
    where: {
      id: enrollmentId,
      instituteId
    },
    include: {
      student: true
    }
  });

  if (!record) {
    throw new HttpError(
      404, "NOT_FOUND", "Student enrollment not found"
    );
  }

  return record;
}

export async function audit(tx, req, action, entityType, entityId, metadata) {
  await tx.auditLog.create({
    data: {
      actorId: req.user.id,
      instituteId: req.tenant.instituteId,
      action,
      entityType,
      entityId,
      requestId: req.id,
      ...(metadata ? { metadata } : {})
    }
  });
}

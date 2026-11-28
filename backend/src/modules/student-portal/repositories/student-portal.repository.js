import { publishedSummary } from '../../assessments/summary.js';

const enrollmentSelect = {
  mediaKey: true,
  id: true,
  studentCode: true,
  status: true,
  enrolledAt: true,
  student: {
    select: {
      id: true,
      fullName: true
    }
  },
  session: {
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true
    }
  },
  academicClass: {
    select: {
      id: true,
      name: true,
      code: true
    }
  },
  section: {
    select: {
      id: true,
      name: true,
      code: true
    }
  },
  course: {
    select: {
      mediaKey: true,
      id: true,
      name: true,
      code: true
    }
  },
  collegeSemester: {select:{id:true,number:true,degree:{select:{id:true,name:true,code:true}},curriculum:{select:{id:true,credits:true,subject:{select:{name:true,code:true}}},orderBy:{id:"asc"}}}},
  batch: {
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true
    }
  }
};

export function studentPortalRepository(db) {
  return {
    accountStatus(userId) {
      return db.user.findUnique({ where: { id: userId }, select: { status: true, emailVerifiedAt: true } });
    },
    account(userId) {
      return db.user.findUnique({ where: { id: userId }, select: { id: true, fullName: true, email: true, emailVerifiedAt: true } });
    },
    profile(role, userId) {
      return role === 'STUDENT'
        ? db.studentProfile.findUnique({ where: { userId }, select: { id: true, fullName: true, phone: true, dateOfBirth: true, address: true } })
        : db.guardianProfile.findUnique({ where: { userId }, select: { id: true, fullName: true, phone: true, occupation: true } });
    },
    institute(instituteId) {
      return db.institute.findUnique({ where: { id: instituteId }, select: { name: true, mediaKey: true } });
    },
    photoEnrollment(where) {
      return db.studentEnrollment.findFirst({ where: { ...where, mediaKey: { not: null } }, select: { id: true }, orderBy: [{ enrolledAt: 'desc' }, { id: 'desc' }] });
    },
    academicStudents(where) {
      return db.studentProfile.findMany({ where, select: { id: true, fullName: true }, orderBy: [{ fullName: 'asc' }, { id: 'asc' }] });
    },
    list(where, page, limit) {
      return db.$transaction([
        db.studentEnrollment.findMany({ where, select: enrollmentSelect, orderBy: [{ enrolledAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit }),
        db.studentEnrollment.count({ where })
      ]);
    },
    enrollment(where, id) {
      return db.studentEnrollment.findFirst({ where: { ...where, id }, select: enrollmentSelect });
    },
    summary(where, id) { return publishedSummary(db, where, id); }
  };
}

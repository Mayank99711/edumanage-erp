import {validateCollegeIntake,collegeIntakeOptions} from './college.js';
import {institutionPolicy,assertAdmissionMode} from '../platform/institution-policy.js';
import {HttpError} from '../../shared/errors.js';

// Existing legacy records remain untouched. New admissions follow the institution type.
// Only a deliberately configured HYBRID institution may accept both classes and courses.
export function newAdmissionMode(policy){
  if(policy.academicMode==='LEGACY'){
    if(['SCHOOL','COACHING'].includes(policy.academicKind))return policy.academicKind;
    throw new HttpError(409,'ACADEMIC_MODE_REQUIRED','Configure the institution academic mode before accepting new admissions.');
  }
  if(policy.academicMode==='HYBRID'&&['SCHOOL','COACHING'].includes(policy.academicKind))return 'HYBRID';
  if(['SCHOOL','COACHING','COLLEGE'].includes(policy.academicMode)&&policy.academicMode===policy.academicKind)return policy.academicMode;
  throw new HttpError(409,'ACADEMIC_MODE_REQUIRED','Configure a valid academic mode for this institution type.');
}

export async function validateSelection(tx, instituteId, input) {
  const policy=await institutionPolicy(tx,instituteId);
  assertAdmissionMode(newAdmissionMode(policy),input);
  const session = await tx.academicSession.findFirst({
    where: {
      id: input.sessionId,
      instituteId,
      active: true,
      closed: false
    }
  });

  if (!session) {
    throw new HttpError(
      400, "INVALID_SESSION", "Academic session unavailable"
    );
  }

  if(input.collegeSemesterId) await validateCollegeIntake(tx,instituteId,input.sessionId,input.collegeSemesterId);

  if (input.classId) {
    const record = await tx.academicClass.findFirst({
      where: {
        id: input.classId,
        instituteId,
        sessionId: input.sessionId,
        active: true
      }
    });

    if (!record) {
      throw new HttpError(
        400, "INVALID_CLASS", "Class unavailable for this session"
      );
    }
  }

  if (input.courseId) {
    const record = await tx.academicCourse.findFirst({
      where: {
        id: input.courseId,
        instituteId,
        active: true
      }
    });

    if (!record) {
      throw new HttpError(
        400, "INVALID_COURSE", "Course unavailable"
      );
    }
  }
}

export async function admissionOptions(db,institute){
    const policy=await institutionPolicy(db,institute.id);
    const mode=newAdmissionMode(policy);
    const [sessions, classes, courses] = await Promise.all([
      db.academicSession.findMany({
        where: {
          instituteId: institute.id,
          active: true,
          closed: false
        },
        select: {
          id: true,
          name: true,
          code: true,
          startDate: true,
          endDate: true
        },
        orderBy: { startDate: "desc" }
      }),
      ["HYBRID","SCHOOL"].includes(mode)?db.academicClass.findMany({
        where: {
          instituteId: institute.id,
          active: true
        },
        select: {
          id: true,
          name: true,
          code: true,
          sessionId: true
        },
        orderBy: { name: "asc" }
      }):Promise.resolve([]),
      ["HYBRID","COACHING"].includes(mode)?db.academicCourse.findMany({
        where: {
          instituteId: institute.id,
          active: true
        },
        select: {
          id: true,
          name: true,
          code: true,
          durationDays: true
        },
        orderBy: { name: "asc" }
      }):Promise.resolve([])
    ]);

    const sessionIds = new Set(sessions.map(s => s.id));

    return {
        institute,
        sessions,
        classes: classes.filter(c => sessionIds.has(c.sessionId)),
        courses: courses,
        academicMode:mode,
        collegeSemesters: await collegeIntakeOptions(db,institute.id,mode)
    };
}

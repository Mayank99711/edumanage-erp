import {institutionPolicy,assertAcademicResource} from '../platform/institution-policy.js';
import {newAdmissionMode} from '../admissions/intake.js';
export async function assertNewCourseContent(db,instituteId){
 const policy=await institutionPolicy(db,instituteId);
 assertAcademicResource(newAdmissionMode(policy),'courses');
}
export async function canAddCourseContent(db,instituteId){
 try{await assertNewCourseContent(db,instituteId);return true;}
 catch(e){if(['ACADEMIC_MODE_DENIED','ACADEMIC_MODE_REQUIRED'].includes(e.code))return false;throw e;}
}

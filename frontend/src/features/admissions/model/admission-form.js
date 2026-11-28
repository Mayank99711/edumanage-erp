import {guardianProblem} from "./guardian-form.js";
export function admissionProgram(form,options){
  if(!options?.sessions?.some(s=>s.id===form.sessionId))return null;
  if([form.classId,form.courseId,form.collegeSemesterId].filter(Boolean).length!==1)return null;
  const item=form.classId?options.classes?.find(c=>c.id===form.classId&&c.sessionId===form.sessionId):form.courseId?options.courses?.find(c=>c.id===form.courseId):options.collegeSemesters?.find(s=>s.id===form.collegeSemesterId&&s.sessionId===form.sessionId);
  return item?(form.collegeSemesterId?`${item.degree?.name||'Degree'} — Semester ${item.number}`:item.name):null;
}
export function validateAdmissionStep(form,options,step,now=new Date()){
  if(step===0){
    const guardianError=guardianProblem(form);if(guardianError)return guardianError;
    if(form.applicantName.trim().length<2||form.applicantName.trim().length>120)return 'Enter your full name (2–120 characters).';
    const dob=new Date(form.dateOfBirth);
    if(!form.dateOfBirth||!Number.isFinite(dob.getTime())||dob>=now)return 'Enter a valid past date of birth.';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())||form.email.trim().length>254)return 'Enter a valid email address.';
    if(!/^[0-9+()\s-]{7,25}$/.test(form.phone.trim()))return 'Enter a valid phone number (7–25 characters).';
    if(form.address.trim().length<5||form.address.trim().length>1000)return 'Enter your residential address (5–1000 characters).';
  }
  if(step===1&&(!admissionProgram(form,options)||form.previousSchool.trim().length>200))return 'Select a valid academic session and exactly one available academic program.';
  return '';
}

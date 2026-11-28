import {HttpError} from '../../shared/errors.js';
import {verified,employeeScope} from '../attendance/checkin-policy.js';
import {enrollmentScope} from '../media/portal-policy.js';
const fail=(s,m)=>{throw new HttpError(s,s===403?'FORBIDDEN':s===404?'NOT_FOUND':'ASSESSMENT_CONFLICT',m)};
export const moduleOf=kind=>kind==='EXAM'?'examinations':'assignments';
export function workScope(tenant,user,kind){
 verified(tenant,user);const base={instituteId:tenant.instituteId,kind};
 if(tenant.role==='INSTITUTE_ADMIN')return base;
 if(['EMPLOYEE','TEACHER'].includes(tenant.role))return {...base,employee:employeeScope(tenant,user)};
 if(['STUDENT','PARENT'].includes(tenant.role)){const e=enrollmentScope(tenant,user.id);return {...base,published:true,OR:[{section:{active:true,studentEnrollments:{some:e}}},{batch:{active:true,studentEnrollments:{some:e}}},{collegeSemester:{enrollments:{some:e}}},{resultsPublished:true,results:{some:{enrollment:e}}}]};}
 fail(403,'Academic work access denied');
}
export function groupScope(work){if([work.sectionId,work.batchId,work.collegeSemesterId].filter(Boolean).length!==1)fail(409,'Invalid academic group');return {instituteId:work.instituteId,status:'ACTIVE',...(work.sectionId?{sectionId:work.sectionId}:work.batchId?{batchId:work.batchId}:{collegeSemesterId:work.collegeSemesterId})};}
export function validateScore(score,max){if(!Number.isInteger(score)||score<0||score>max)fail(409,'Score must be between zero and maximum marks');return score;}
export function assertSubmission(work,now=new Date()){if(work.kind!=='ASSIGNMENT'||!work.published||work.resultsPublished||now>work.dueAt)fail(409,'Assignment is not accepting submissions');}
export function assertEditable(work){if(work.published||work.resultsPublished)fail(409,'Published academic work cannot be edited');}
export function assertGrading(work){if(!work.published||work.resultsPublished)fail(409,'Publish academic work first; released results are locked');}

export const QUESTION_TYPES=['MCQ','SHORT_ANSWER','LONG_ANSWER','PRACTICAL'];
export function validateQuestions(questions,maxMarks,{publishing=false}={}){
 if(!Array.isArray(questions)||questions.length>50)fail(409,'Add up to 50 questions');
 let total=0;
 const clean=questions.map(q=>{
  if(!q||!QUESTION_TYPES.includes(q.type)||typeof q.prompt!=='string'||!q.prompt.trim()||q.prompt.trim().length>2000)fail(409,'Every question needs valid text and type');
  if(!Number.isInteger(q.marks)||q.marks<1||q.marks>10000)fail(409,'Enter positive whole marks for each question');
  const options=Array.isArray(q.options)?q.options.map(o=>typeof o==='string'?o.trim():''):[];
  if(q.type==='MCQ'&&(options.length!==4||options.some(o=>!o||o.length>300)||new Set(options.map(o=>o.toLowerCase())).size!==4))fail(409,'MCQ requires four distinct options');
  if(q.type!=='MCQ'&&options.length)fail(409,'Only MCQ can have options');
  total+=q.marks;return {type:q.type,prompt:q.prompt.trim(),marks:q.marks,options};
 });
 if(total>maxMarks||publishing&&(!clean.length||total!==maxMarks))fail(409,'Question marks must equal maximum marks before publication');
 return clean;
}
// Offline question papers belong to authorized staff, never learner APIs.
export function visibleWork(work,role){return ['STUDENT','PARENT'].includes(role)&&work.kind==='EXAM'?{...work,questions:[]}:work;}
export function assignmentResponse(work,body){
 const qs=work.questions||[];
 if(!qs.length){if(typeof body.submission!=='string'||!body.submission.trim()||body.answers!==undefined)fail(409,'Enter your assignment response');return body.submission.trim();}
 if(body.submission!==undefined||!Array.isArray(body.answers)||body.answers.length!==qs.length)fail(409,'Answer every assignment question');
 const result=body.answers.map((a,i)=>{if(typeof a!=='string'||!a.trim()||a.trim().length>4000)fail(409,'Each answer must contain 1 to 4000 characters');const answer=a.trim();if(qs[i].type==='MCQ'&&!qs[i].options.includes(answer))fail(409,'Select a valid MCQ option');return `${i+1}. ${answer}`;}).join('\n\n');
 if(result.length>8000)fail(409,'Combined answers exceed 8000 characters');return result;
}

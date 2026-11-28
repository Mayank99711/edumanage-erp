import {HttpError} from '../../shared/errors.js';
import {validateQuestions} from './policy.js';
const fail=m=>{throw new HttpError(409,'ONLINE_EXAM_CONFLICT',m)};
export const online=w=>w.kind==='EXAM'&&w.examMode==='ONLINE';
export function examConfig(kind,b,previous={}){
 const examMode=b.examMode??previous.examMode??'OFFLINE';
 const durationMinutes=b.durationMinutes!==undefined?b.durationMinutes:previous.durationMinutes??null;
 const passingMarks=b.passingMarks!==undefined?b.passingMarks:previous.passingMarks??null;
 if(kind!=='EXAM'&&(examMode!=='OFFLINE'||durationMinutes!==null||passingMarks!==null))fail('Assignments cannot use exam configuration');
 if(passingMarks!==null&&(!Number.isInteger(passingMarks)||passingMarks<0||passingMarks>b.maxMarks))fail('Passing marks must be between zero and maximum marks');
 if(examMode==='ONLINE'&&(!Number.isInteger(durationMinutes)||durationMinutes<1||durationMinutes>240||passingMarks===null))fail('Online exams require duration (1–240 minutes) and passing marks');
 return {examMode,durationMinutes:examMode==='ONLINE'?durationMinutes:null,passingMarks};
}
export function examQuestions(questions,max,config,publishing=false){const cleaned=validateQuestions(questions,max,{publishing});return cleaned.map((q,i)=>{const key=questions[i].correctOption;if(config.examMode==='ONLINE'&&q.type==='MCQ'){if(!Number.isInteger(key)||key<0||key>=q.options.length)fail('Choose the correct option for each online MCQ');return {...q,correctOption:key};}return q;});}
export const deadline=w=>new Date(+new Date(w.dueAt)+w.durationMinutes*60000);
export function assertWindow(w,now=new Date()){if(!online(w)||!w.published||w.resultsPublished||now<new Date(w.dueAt)||now>=deadline(w))fail('Online exam is not open');}
export function safeQuestions(w){return w.questions.map(({correctOption,...q})=>q);}
export function cleanAnswers(w,answers){if(!Array.isArray(answers)||answers.length!==w.questions.length)fail('Invalid answer count');const clean=answers.map((a,i)=>{if(typeof a!=='string'||a.length>4000)fail('Invalid answer');const v=a.trim(),q=w.questions[i];if(v&&q.type==='MCQ'&&!q.options.includes(v))fail('Invalid MCQ choice');return v;});if(clean.join('').length>20000)fail('Combined answer limit is 20,000 characters');return clean;}
export function evaluate(w,answers){const a=cleanAnswers(w,answers);let objectiveScore=0,manualMax=0;w.questions.forEach((q,i)=>{if(q.type==='MCQ'){if(a[i]===q.options[q.correctOption])objectiveScore+=q.marks;}else manualMax+=q.marks;});return {objectiveScore,manualMax,score:manualMax===0?objectiveScore:null,submission:a.map((v,i)=>`${i+1}. ${v||'[Unanswered]'}`).join('\n\n')};}
export function assertOnlineGrade(w,result,score,feedback,now=new Date()){if(now<deadline(w))fail('Grade online exams after the examination closes');if(!result?.submittedAt){if(score!==0||!feedback.trim())fail('Absent learners must receive zero with a reason');return;}const {objectiveScore,manualMax}=evaluate(w,result.onlineAnswers);if(score<objectiveScore||score>objectiveScore+manualMax)fail(`Total must include automatic MCQ marks (${objectiveScore}); descriptive marks range 0–${manualMax}`);}

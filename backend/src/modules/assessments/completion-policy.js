import {HttpError} from '../../shared/errors.js';
const invalid=m=>new HttpError(400,'VALIDATION_ERROR',m), conflict=m=>new HttpError(409,'ACADEMIC_COMPLETION_CONFLICT',m);
export function creditSummary(curriculum,grades){
 if(!curriculum.length||curriculum.length>200||grades.length!==curriculum.length)throw invalid('Enter a grade for every configured semester subject');
 const map=new Map(grades.map(g=>[g.subjectId,g]));if(map.size!==grades.length)throw invalid('Duplicate subject grades');
 const subjects=curriculum.map(c=>{const g=map.get(c.subjectId);if(!g||!Number.isInteger(g.pointsHundredths)||g.pointsHundredths<0||g.pointsHundredths>1000||typeof g.passed!=='boolean'||!Number.isInteger(c.credits)||c.credits<1||c.credits>30)throw invalid('Invalid credit or approved grade point');return {subjectId:c.subjectId,subject:c.subject.name,credits:c.credits,pointsHundredths:g.pointsHundredths,passed:g.passed};});
 const credits=subjects.reduce((n,s)=>n+s.credits,0),weighted=subjects.reduce((n,s)=>n+s.credits*s.pointsHundredths,0);
 return {subjects,credits,weighted,earnedCredits:subjects.reduce((n,s)=>n+(s.passed?s.credits:0),0),sgpa:Math.round(weighted/credits)/100,allPassed:subjects.every(s=>s.passed),scale:10};
}
export function cumulative(transcripts){const credits=transcripts.reduce((n,s)=>n+s.credits,0),weighted=transcripts.reduce((n,s)=>n+s.weighted,0);return {credits,earnedCredits:transcripts.reduce((n,s)=>n+s.earnedCredits,0),cgpa:credits?Math.round(weighted/credits)/100:null};}
export function assertNextSemester(current,next,transcript,today){if(!transcript?.allPassed)throw conflict('Publish an all-passed semester transcript first');if(!next||next.degreeId!==current.degreeId||next.number!==current.number+1||+next.startOn<=+current.endOn||+current.endOn>=+today||!next.session?.active||next.session.closed||+next.endOn<+today)throw conflict('Select the next semester of this degree in an open session with a valid later date range');}
export function reportMarks(works){if(!works.length)throw conflict('No scheduled examinations in the selected period');if(works.some(w=>!w.published||!w.resultsPublished||w.results.length!==1||!Number.isInteger(w.results[0].score)||w.results[0].score<0||w.results[0].score>w.maxMarks))throw conflict('All examinations in the selected period must have published marks for this student');const rows=works.map(w=>({id:w.id,title:w.title,subject:w.subject.name,date:w.dueAt.toISOString(),score:w.results[0].score,maxMarks:w.maxMarks}));const marks=rows.reduce((n,r)=>n+r.score,0),maxMarks=rows.reduce((n,r)=>n+r.maxMarks,0);if(maxMarks<1)throw conflict('Invalid examination marks');return {rows,marks,maxMarks,percentage:Math.round(marks*10000/maxMarks)/100};}
export function assertCourseCompletion({total,completed,marks,maxMarks,minimumPercentage}){if(total<1||completed!==total)throw conflict('Complete all published learning materials first');if(maxMarks<1||marks*100<minimumPercentage*maxMarks)throw conflict('Published examination marks do not meet the configured completion threshold');}

// Only the latest approved revision contributes to a semester's GPA. Keep all old rows for audit.
export function effectiveTranscripts(rows){
 const superseded=new Set(rows.filter(r=>r.kind==='COLLEGE_REVISION').map(r=>r.snapshot.priorRecordId));
 return rows.filter(r=>['COLLEGE_TRANSCRIPT','COLLEGE_REVISION'].includes(r.kind)&&!superseded.has(r.id));
}
export function revisedTranscript(prior,grades,revisionType){
 if(!prior?.subjects?.length||!['CORRECTION','RETAKE'].includes(revisionType))throw invalid('A published transcript and valid revision type are required');
 const revised=creditSummary(prior.subjects.map(s=>({subjectId:s.subjectId,subject:{name:s.subject},credits:s.credits})),grades);
 let changed=false;
 for(const s of revised.subjects){const old=prior.subjects.find(p=>p.subjectId===s.subjectId);const difference=s.pointsHundredths!==old.pointsHundredths||s.passed!==old.passed;
 if(difference){changed=true;if(revisionType==='RETAKE'&&old.passed)throw conflict('Retake cannot change previously passed subjects');}}
 if(!changed)throw conflict('No grade changes supplied');return revised;
}
export function assertSchoolPromotion(current,target,report,today){
 if(!current?.sectionId||!current?.classId||current.collegeSemesterId||current.courseId||current.status!=='ACTIVE')throw conflict('Active school enrollment required');
 if(!report||report.from!==current.session.startDate.toISOString().slice(0,10)||report.to!==current.session.endDate.toISOString().slice(0,10))throw conflict('Publish a full-session school report card first');
 const c=target?.academicClass,s=c?.session;
 if(!target?.active||!c?.active||!s?.active||s.closed||s.id===current.sessionId||+current.session.endDate>=+today||+s.startDate<=+current.session.endDate||+s.endDate<+today)throw conflict('Select an active class and section in a later open session after the current session ends');
}

// Historical corrections may adjust marks, but cannot silently invalidate a completed progression.
export function historicalRevision(prior,grades,revisionType,progressed){
 const revised=revisedTranscript(prior,grades,revisionType);
 if(progressed&&(revisionType!=='CORRECTION'||!revised.allPassed))throw conflict('A progressed semester requires a correction that preserves pass eligibility. Escalate progression reversals separately.');
 return revised;
}

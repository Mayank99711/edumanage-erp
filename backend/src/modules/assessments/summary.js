import {HttpError} from '../../shared/errors.js';
export function summarizePublished(rows){
 const subjects=new Map();
 for(const row of rows){const w=row.work;if(!w?.published||!w.resultsPublished||w.kind!=='EXAM'||!Number.isInteger(row.score)||row.score<0||!Number.isInteger(w.maxMarks)||w.maxMarks<1||row.score>w.maxMarks)continue;
 const key=w.subject.id;let s=subjects.get(key);if(!s){s={subjectId:key,subject:w.subject.name,marks:0,maxMarks:0,exams:[]};subjects.set(key,s);}
 s.marks+=row.score;s.maxMarks+=w.maxMarks;s.exams.push({id:w.id,title:w.title,date:w.dueAt,score:row.score,maxMarks:w.maxMarks,feedback:row.feedback||''});}
 const data=[...subjects.values()].map(s=>({...s,percentage:Math.round(s.marks*10000/s.maxMarks)/100}));
 const marks=data.reduce((n,s)=>n+s.marks,0),maxMarks=data.reduce((n,s)=>n+s.maxMarks,0);
 return {subjects:data,marks,maxMarks,percentage:maxMarks?Math.round(marks*10000/maxMarks)/100:null};
}
export async function publishedSummary(db,where,id){
 const enrollment=await db.studentEnrollment.findFirst({where:{...where,id},select:{id:true,studentCode:true,student:{select:{fullName:true}},session:{select:{name:true}},academicClass:{select:{name:true}},section:{select:{name:true}},course:{select:{name:true}},batch:{select:{name:true}},collegeSemester:{select:{number:true,degree:{select:{name:true}}}}}});
 if(!enrollment)throw new HttpError(404,'NOT_FOUND','Enrollment not found');
 if(enrollment.collegeSemester)return {enrollment,kind:'COLLEGE',subjects:[],marks:0,maxMarks:0,percentage:null};
 const rows=await db.academicResult.findMany({where:{instituteId:where.instituteId,enrollmentId:id,score:{not:null},work:{instituteId:where.instituteId,kind:'EXAM',published:true,resultsPublished:true}},select:{score:true,feedback:true,work:{select:{id:true,title:true,dueAt:true,maxMarks:true,kind:true,published:true,resultsPublished:true,subject:{select:{id:true,name:true}}}}},orderBy:[{work:{dueAt:'asc'}},{id:'asc'}],take:501});
 if(rows.length>500)throw new HttpError(409,'SUMMARY_LIMIT','More than 500 released exams. Use examination results until date-filtered reports are available.');
 return {enrollment,kind:enrollment.academicClass?'SCHOOL':'COACHING',...summarizePublished(rows)};
}

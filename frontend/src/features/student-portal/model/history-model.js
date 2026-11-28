export function enrollmentDetails(row){
 const r=row||{};
 const type=r.collegeSemester?'College':r.academicClass?'School':r.course?'Coaching / course':'Academic program';
 const program=r.collegeSemester?.degree?.name||r.academicClass?.name||r.course?.name||'Program not assigned';
 const group=r.collegeSemester?`Semester ${r.collegeSemester.number}`:r.section?.name||r.batch?.name||'Not assigned';
 const groupLabel=r.collegeSemester?'Semester':r.academicClass?'Section':r.course?'Batch':'Academic group';
 return {type,program,group,groupLabel,session:r.session?.name||'Not assigned',enrolledOn:r.enrolledAt?.slice(0,10)||'Not available'};
}
export function selectedStudentId(students,selection){return students.some(s=>s.id===selection)?selection:'';}
export function historyParams(page,studentId){return {page,limit:12,...(studentId?{studentId}:{})};}

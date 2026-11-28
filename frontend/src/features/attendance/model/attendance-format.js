

export const STATUSES=['PRESENT','ABSENT','LATE','EXCUSED'];

export const label=s=>({PRESENT:'Present',ABSENT:'Absent',LATE:'Late',EXCUSED:'Excused'})[s]||'Not marked';

export const today=()=>new Date(Date.now()+330*60000).toISOString().slice(0,10);

export const message=e=>e.response?.data?.error?.message||'Request failed. Please retry.';

export const name=(kind,row)=>kind==='students'?row.student?.fullName:row.membership?.user?.fullName;

export const program=row=>[row.academicClass?.name||row.course?.name||row.collegeSemester?.degree?.name,row.section?.name||row.batch?.name||(row.collegeSemester?`Semester ${row.collegeSemester.number}`:null)].filter(Boolean).join(' / ');

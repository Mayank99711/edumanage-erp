

export const today=()=>new Date(Date.now()+330*60000).toISOString().slice(0,10);

export const nextWeek=()=>new Date(Date.now()+330*60000+6*86400000).toISOString().slice(0,10);

export const hhmm=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;

export const message=e=>e.response?.data?.error?.message||'Unable to complete request. Please retry.';

export const groupName=r=>[r.section?.academicClass?.name||r.batch?.course?.name||r.collegeSemester?.degree?.name,r.section?.name||r.batch?.name||(r.collegeSemester?`Semester ${r.collegeSemester.number}`:'')].filter(Boolean).join(' · ');

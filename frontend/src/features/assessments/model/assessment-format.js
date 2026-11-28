

export const message=e=>e.response?.data?.error?.message||e.message||'Unable to complete request';

export const group=w=>[w.section?.academicClass?.name||w.batch?.course?.name||w.collegeSemester?.degree?.name,w.section?.name||w.batch?.name||(w.collegeSemester?`Semester ${w.collegeSemester.number}`:'')].filter(Boolean).join(' · ');

export const date=v=>new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'});

export const local=v=>v?new Date(+new Date(v)+330*60000).toISOString().slice(0,16):'';

export function examPublishBlock(work,allowed,now=Date.now()){if(!allowed)return 'Ask your institute administrator to grant Examinations → Publish permission.';if(work.examMode==='ONLINE'&&now>=+new Date(work.dueAt))return 'Edit the draft and set a future exam start time before publishing.';return '';}



import { f, lookup, student, employee } from './field-descriptors.js';
export { f, lookup, student, employee };
import { librarySpecs } from '../../library/model/library-specs.js';
import { hrPayrollSpecs } from '../../hr-payroll/model/hrPayroll-specs.js';
import { expenseSpecs } from '../../accounting/model/expense-specs.js';
import { communicationSpecs } from '../../communication/model/communication-specs.js';
import { transportSpecs } from '../../transport/model/transport-specs.js';
import { hostelSpecs } from '../../hostel/model/hostel-specs.js';
import { certificateSpecs } from '../../certificates/model/certificate-specs.js';
import { collegeSpecs } from '../../academics/model/college-specs.js';

export const placeholders={title:'Enter title',author:'e.g. David Flanagan',catalogCode:'e.g. LIB-001',copies:'e.g. 10',name:'Enter name',code:'Enter a unique code',vehicleNumber:'Enter vehicle registration',building:'e.g. Block A',roomNumber:'e.g. 101',capacity:'Enter capacity'};





export const specs = {
  ...librarySpecs,
  ...hrPayrollSpecs,
  ...expenseSpecs,
  ...communicationSpecs,
  ...transportSpecs,
  ...hostelSpecs,
  ...certificateSpecs,
  ...collegeSpecs
};

export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100);

export const date=s=>s?.slice(0,10)||'—';

export const msg=e=>e.response?.data?.error?.message||e.message||'Request failed';

export const label=s=>s.replaceAll('_',' ').toLowerCase().replace(/^./,x=>x.toUpperCase());

export const actions={leave:{PENDING:['APPROVED','REJECTED']},payroll:{DRAFT:['APPROVED'],APPROVED:['PAID']},expenses:{PENDING:['APPROVED','REJECTED'],APPROVED:['PAID']},notices:{DRAFT:['PUBLISHED'],PUBLISHED:['ARCHIVED']},certificates:{DRAFT:['ISSUED'],ISSUED:['REVOKED']}};

export const actionLabel={EDIT:'Save changes',DELETE:'Delete draft / unused plan',CANCEL:'Cancel expense',RECALCULATE:'Recalculate draft',WITHDRAW:'Withdraw request',APPROVED:'Approve',REJECTED:'Reject',PAID:'Confirm paid',PUBLISHED:'Publish',ARCHIVED:'Archive',ISSUED:'Issue',REVOKED:'Revoke',RETURN:'Return book',RELEASE:'Release allocation'};

export const lifecycleActions=(kind,r)=>kind==='loans'&&!r.returnedAt?['RETURN']:['transport','hostel'].includes(kind)&&r.active?['RELEASE']:actions[kind]?.[r.status]||[];

export const getActions=(kind,r)=>[...lifecycleActions(kind,r),...(kind==='salary'&&!r.historyLocked?['EDIT','DELETE']:kind==='payroll'&&r.status==='DRAFT'?['RECALCULATE','DELETE']:kind==='expenses'&&r.status==='PENDING'?['EDIT','CANCEL']:['notices','certificates'].includes(kind)&&r.status==='DRAFT'?['EDIT','DELETE']:[])];

export const canDownload=(kind,r)=>kind==='payroll'&&r.status==='PAID'||kind==='certificates'&&r.status==='ISSUED';

export function bodyFrom(form,fields){const d=Object.fromEntries(new FormData(form));for(const field of fields){if(field.type==='number')d[field.key]=Number(d[field.key]);if(field.type==='money'){const x=d[field.key];if(!/^\d{1,8}(\.\d{1,2})?$/.test(x))throw new Error('Enter an amount with up to two decimal places');const [a,b='']=x.split('.');d[field.key]=Number(a)*100+Number(b.padEnd(2,'0'));}}return d;}

export function summary(kind,r){if(kind==='loans')return r.title?.title;if(kind==='transport')return r.route?.name;if(kind==='hostel')return `${r.room?.building} / ${r.room?.roomNumber}`;if(kind==='rooms')return `${r.building} / ${r.roomNumber}`;if(kind==='salary'||kind==='payroll'||kind==='leave')return r.employee?.membership?.user?.fullName||'My record';if(kind==='semesters')return `${r.degree?.name} · Semester ${r.number}`;return r.title||r.name||r.subject?.name||specs[kind].label;}

export function details(kind,r){const student=r.enrollment?.student?.fullName;switch(kind){case 'titles':return `${r.author} · ${r.catalogCode} · ${r.copies} copies`;case 'loans':return `${student} · Due ${date(r.dueOn)} · ${r.returnedAt?'Returned '+date(r.returnedAt):'Issued'}`;case 'leave':return `${date(r.startOn)} to ${date(r.endOn)} · ${r.reason}${r.reviewNote?' · '+r.reviewNote:''}`;case 'salary':return `From ${r.effectiveMonth} · Base ${money(r.basePaise)} · Allowances ${money(r.allowancePaise)} · Deductions ${money(r.deductionPaise)}`;case 'payroll':return `${r.month} · Gross ${money(r.grossPaise)} · Deductions ${money(r.deductionPaise)} · Net ${money(r.netPaise)}`;case 'expenses':return `${r.category} · ${money(r.amountPaise)} · ${date(r.expenseOn)}${r.reviewNote?' · '+r.reviewNote:''}`;case 'notices':return `${label(r.audience)} · ${r.body}`;case 'routes':return `${r.vehicleNumber} · ${r.capacity} seats · ${r.pickupDetails}`;case 'transport':return `${student} · ${r.active?'Active':'Released'} · ${r.route?.pickupDetails}`;case 'rooms':return `${r.capacity} beds`;case 'hostel':return `${student} · ${r.active?'Active':'Released'}`;case 'certificates':return `${student} · ${r.certificateNo}${r.issuedAt?' · Issued '+date(r.issuedAt):''}`;case 'departments':return r.code;case 'degrees':return `${r.department?.name} · ${r.code} · ${r.semesterCount} semesters`;case 'semesters':return `${r.session?.name} · ${date(r.startOn)} to ${date(r.endOn)}`;default:return '';}}

export const createLabels={titles:'Add book',loans:'Issue book',leave:'Create leave request',salary:'Add salary plan',payroll:'Create payroll',expenses:'Add expense',notices:'Create notice',routes:'Add transport route',transport:'Assign transport',rooms:'Add hostel room',hostel:'Allocate room',certificates:'Create certificate',departments:'Add department',degrees:'Add degree',semesters:'Add semester','semester-subjects':'Add subject to semester'};

export const descriptions={titles:'Add books to the catalogue before issuing them to students.',loans:'Issue available books, track due dates and record returns.',leave:'Review employee leave requests and record decisions.',salary:'Configure employee salary components and effective months.',payroll:'Create monthly payroll, review and confirm verified payments.',expenses:'Record institutional expenses, approvals and verified payments.',notices:'Create and publish announcements for selected audiences.',routes:'Manage transport routes, vehicle numbers and seat capacity.',transport:'Assign students to transport routes and release allocations.',rooms:'Maintain hostel rooms and bed capacity.',hostel:'Assign students to hostel rooms and release allocations.',certificates:'Create, issue and revoke student certificates.',departments:'Maintain the college department register.',degrees:'Configure degree programmes within departments.',semesters:'Define semesters within degree programmes and academic sessions.','semester-subjects':'Assign academic subjects and credit values to each semester.'};

export const person=r=>r.enrollment?.student?.fullName||'—';

export const staffName=r=>r.employee?.membership?.user?.fullName||'—';

export const statusOf=(kind,r)=>r.status?label(r.status):kind==='loans'?r.returnedAt?'Returned':'Issued':typeof r.active==='boolean'?r.active?'Active':'Released':'—';

export const statusTone=s=>['Approved','Paid','Published','Issued','Active','Returned'].includes(s)?'positive':['Pending','Draft'].includes(s)?'pending':['Rejected','Revoked'].includes(s)?'negative':'neutral';

export const col=(heading,read)=>({heading,read});

export const columns={
 titles:[col('Book title',r=>r.title),col('Author',r=>r.author),col('Catalogue code',r=>r.catalogCode),col('Total copies',r=>r.copies)],
 loans:[col('Book title',r=>r.title?.title),col('Student',person),col('Return due date',r=>date(r.dueOn)),col('Returned on',r=>date(r.returnedAt))],
 leave:[col('Employee',staffName),col('Start date',r=>date(r.startOn)),col('End date',r=>date(r.endOn)),col('Reason',r=>r.reason),col('Review note',r=>r.reviewNote)],
 salary:[col('Employee',staffName),col('Effective month',r=>r.effectiveMonth),col('Basic salary',r=>money(r.basePaise)),col('Allowances',r=>money(r.allowancePaise)),col('Deductions',r=>money(r.deductionPaise)),col('History',r=>r.historyLocked?'Locked — payroll exists':'Editable')],
 payroll:[col('Employee',staffName),col('Month',r=>r.month),col('Gross pay',r=>money(r.grossPaise)),col('Deductions',r=>money(r.deductionPaise)),col('Net pay',r=>money(r.netPaise))],
 expenses:[col('Expense',r=>r.title),col('Category',r=>r.category),col('Expense date',r=>date(r.expenseOn)),col('Amount',r=>money(r.amountPaise)),col('Review note',r=>r.reviewNote)],
 notices:[col('Title',r=>r.title),col('Audience',r=>label(r.audience)),col('Message',r=>r.body),col('Published on',r=>date(r.publishedAt))],
 routes:[col('Route name',r=>r.name),col('Vehicle number',r=>r.vehicleNumber),col('Seat capacity',r=>r.capacity),col('Pickup details',r=>r.pickupDetails)],
 transport:[col('Student',person),col('Route',r=>r.route?.name),col('Vehicle number',r=>r.route?.vehicleNumber)],
 rooms:[col('Building',r=>r.building),col('Room number',r=>r.roomNumber),col('Bed capacity',r=>r.capacity)],
 hostel:[col('Student',person),col('Building',r=>r.room?.building),col('Room number',r=>r.room?.roomNumber)],
 certificates:[col('Certificate',r=>r.title),col('Student',person),col('Certificate number',r=>r.certificateNo),col('Issued on',r=>date(r.issuedAt))],
 departments:[col('Department',r=>r.name),col('Code',r=>r.code)],
 degrees:[col('Degree',r=>r.name),col('Department',r=>r.department?.name),col('Code',r=>r.code),col('Semesters',r=>r.semesterCount)],
 'semester-subjects':[col('Degree',r=>r.semester?.degree?.name),col('Semester',r=>r.semester?.number),col('Subject',r=>r.subject?.name),col('Credits',r=>r.credits)],
 semesters:[col('Degree',r=>r.degree?.name),col('Semester',r=>r.number),col('Academic session',r=>r.session?.name),col('Start date',r=>date(r.startOn)),col('End date',r=>date(r.endOn))]
};

export const hasStatus=kind=>['loans','leave','payroll','expenses','notices','transport','hostel','certificates'].includes(kind);

export const emptyLabels={loans:'No book loans',leave:'No leave requests',salary:'No salary plans',payroll:'No payroll records',expenses:'No expenses',notices:'No notices',routes:'No transport routes',transport:'No transport allocations',rooms:'No hostel rooms',hostel:'No hostel allocations',certificates:'No certificates',departments:'No departments',degrees:'No degrees',semesters:'No semesters','semester-subjects':'No curriculum subjects'};

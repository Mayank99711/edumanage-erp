import {HttpError} from '../../shared/errors.js';
export const invalid=m=>new HttpError(400,'VALIDATION_ERROR',m);
export const conflict=m=>new HttpError(409,'OPERATION_CONFLICT',m);
export function transition(current,next,allowed){if(!allowed[current]?.includes(next))throw conflict('This action is not allowed in the current state. Refresh and try again.');return next;}
export function checkCapacity(used,capacity){if(!Number.isInteger(used)||used<0||!Number.isInteger(capacity)||capacity<1)throw invalid('Invalid capacity');if(used>=capacity)throw conflict('No availability remaining');}
export function salaryAmounts(base,allowance,deduction){if(![base,allowance,deduction].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000)||base===0||base+allowance>1000000000||deduction>base+allowance)throw invalid('Invalid salary components');return {grossPaise:base+allowance,deductionPaise:deduction,netPaise:base+allowance-deduction};}
export function checkRange(start,end){if(!Number.isFinite(+start)||!Number.isFinite(+end)||+start>+end)throw invalid('End date must not precede start date');}
export function academicKind(slug){const s=String(slug||'').toLowerCase();if(['college','colleges','university','universities'].includes(s))return 'COLLEGE';if(['school','schools','pre-school','preschool','pre-schools','preschools','pre-primary-school','pre-primary'].includes(s))return 'SCHOOL';if(['coaching','coaching-centre','coaching-centres','coaching-center','coaching-centers','coaching-institute','coaching-institutes','tuition-centres','tuition-centers','tuition-centre','tuition-center'].includes(s))return 'COACHING';return 'UNCLASSIFIED';}
export const workflows={leave:{PENDING:['APPROVED','REJECTED']},payroll:{DRAFT:['APPROVED'],APPROVED:['PAID']},expenses:{PENDING:['APPROVED','REJECTED'],APPROVED:['PAID']},notices:{DRAFT:['PUBLISHED'],PUBLISHED:['ARCHIVED']},certificates:{DRAFT:['ISSUED'],ISSUED:['REVOKED']}};

// Keep circulation records immutable and prevent stale catalogue edits.
export function libraryChange(book, input, openLoans, totalLoans) {
 if(input.version!==book.version)throw conflict('Book changed. Refresh and try again.');
 if(input.action==='DELETE'){if(totalLoans>0)throw conflict('Books with borrowing history cannot be deleted. Archive instead.');return null;}
 if(input.action==='ARCHIVE'){if(!book.active)throw conflict('Book already archived');if(openLoans>0)throw conflict('Return outstanding copies before archiving');return {active:false,version:{increment:1}};}
 if(input.action==='RESTORE'){if(book.active)throw conflict('Book is already active');return {active:true,version:{increment:1}};}
 if(input.action==='EDIT'){if(!book.active)throw conflict('Restore this book before editing');if(input.copies<openLoans)throw conflict('Total copies cannot be below currently issued copies');const {title,author,catalogCode,copies}=input;const metadata=Object.fromEntries(['categoryId','isbn','publisher','edition','language','shelf','description'].filter(k=>Object.hasOwn(input,k)).map(k=>[k,input[k]||null]));return {title,author,catalogCode,copies,...metadata,version:{increment:1}};}
 throw invalid('Unsupported catalogue action');
}

// A resource's identity is preserved once it has allocation history.
export function facilityChange(kind,record,input,occupied,history){
 if(!['routes','rooms'].includes(kind))throw invalid('Unknown facility');
 if(input.version!==record.version)throw conflict('Record changed. Refresh and try again.');
 if(!Number.isInteger(occupied)||occupied<0||!Number.isInteger(history)||history<occupied)throw invalid('Invalid allocation counts');
 if(input.action==='DELETE'){if(history)throw conflict('Allocation history must be preserved. Archive instead.');return null;}
 if(input.action==='ARCHIVE'){if(!record.active)throw conflict('Already archived');if(occupied)throw conflict('Release active allocations first');return {active:false,version:{increment:1}};}
 if(input.action==='RESTORE'){if(record.active)throw conflict('Already active');return {active:true,version:{increment:1}};}
 if(input.action==='EDIT'){
  if(!record.active)throw conflict('Restore the record before editing');
  if(!Number.isInteger(input.capacity)||input.capacity<Math.max(1,occupied)||input.capacity>1000)throw conflict('Capacity cannot be below active allocations or outside 1–1000');
  const keys=kind==='routes'?['name','vehicleNumber','pickupDetails']:['building','roomNumber'];
  if(history&&keys.some(k=>input[k]!==record[k]))throw conflict('Identity and route details are locked after allocation. Create a new record to change them.');
  return {capacity:input.capacity,...Object.fromEntries(keys.map(k=>[k,input[k]])),version:{increment:1}};
 }
 throw invalid('Unsupported facility action');
}


// Operational edits cannot rewrite an approved, paid, published or issued record.
export const managedKinds=['leave','salary','payroll','expenses','notices','certificates'];
export function businessChange(kind,record,input,{payrollHistory=0,plan=null}={}){
 if(!managedKinds.includes(kind))throw invalid('Unsupported record type');
 if(!Number.isInteger(input.version)||input.version!==record.version)throw conflict('Record changed. Refresh and retry.');
 const bump={version:{increment:1}};
 if(kind==='leave'){
  if(input.action!=='WITHDRAW'||record.status!=='PENDING')throw conflict('Only pending leave can be withdrawn');
  return {...bump,status:'WITHDRAWN'};
 }
 if(kind==='salary'){
  if(payrollHistory)throw conflict('Salary history is locked. Create a new effective-month plan instead.');
  if(input.action==='DELETE')return null;
  if(input.action!=='EDIT')throw invalid('Unsupported salary action');
  salaryAmounts(input.basePaise,input.allowancePaise,input.deductionPaise);
  return {...bump,basePaise:input.basePaise,allowancePaise:input.allowancePaise,deductionPaise:input.deductionPaise};
 }
 if(kind==='expenses'){
  if(record.status!=='PENDING')throw conflict('Only pending expenses can be changed');
  if(input.action==='CANCEL')return {...bump,status:'CANCELLED'};
  if(input.action==='EDIT')return {...bump,title:input.title,category:input.category,amountPaise:input.amountPaise,expenseOn:input.expenseOn};
 }
 if(['payroll','notices','certificates'].includes(kind)){
  if(record.status!=='DRAFT')throw conflict('Only draft records can be changed');
  if(input.action==='DELETE')return null;
  if(kind==='payroll'&&input.action==='RECALCULATE'){
   if(!plan)throw conflict('No effective salary plan');
   return {...bump,planId:plan.id,...salaryAmounts(plan.basePaise,plan.allowancePaise,plan.deductionPaise)};
  }
  if(kind==='notices'&&input.action==='EDIT')return {...bump,title:input.title,body:input.body,audience:input.audience};
  if(kind==='certificates'&&input.action==='EDIT')return {...bump,title:input.title};
 }
 throw invalid('Unsupported record action');
}

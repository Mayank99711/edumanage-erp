

export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format((n||0)/100);

export const paise=s=>{if(!/^\d{1,8}(\.\d{1,2})?$/.test(s))throw new Error('Enter a valid rupee amount with up to two decimals.');const [r,p='']=s.split('.');const n=Number(r)*100+Number(p.padEnd(2,'0'));if(n>1000000000)throw new Error('Amount exceeds the supported limit.');return n;};

export const errorText=e=>e.response?.data?.error?.message||e.message||'Unable to complete request';

export const day=()=>new Date(Date.now()+330*60000).toISOString().slice(0,10);

export const program=e=>[e.academicClass?.name||e.course?.name,e.section?.name||e.batch?.name,e.session?.name].filter(Boolean).join(' · ');

export function downloadReceipt(charge,payment,instituteName){const text=[instituteName||'Institution','PAYMENT RECEIPT',payment.receiptNo,`Student: ${charge.enrollment.student.fullName}`,`Student reference: ${charge.enrollment.studentCode}`,`Fee: ${charge.title} / Installment ${charge.installment}`,`Received: ${money(payment.amountPaise)}`,`Method: ${payment.method}`,`Reference: ${payment.reference||'Not applicable'}`,`Recorded: ${new Date(payment.receivedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST`,payment.method==='RAZORPAY_TEST'?'TEST PAYMENT — no real funds transferred.':'Recorded manual payment only.'].join('\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`${payment.receiptNo}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

export const availabilityMessage={DISABLED:'Online payment is not enabled. Contact your institution accounts office.',PRODUCTION_DISABLED:'Online test payment is not available in this environment.',TEST_CONFIG_REQUIRED:'Online payment setup is incomplete. Contact your administrator.',TEST_DATABASE_REQUIRED:'Online checkout is available only in the separate test workspace. No live online collection is enabled.',INSTITUTE_NOT_ENABLED:'Online payment is not enabled for this institution.',UNREACHABLE:'Unable to verify online payment availability. Try refreshing.'};

export function checkoutUnavailableMessage(availability) {
  if (!availability) return 'Checking secure checkout availability.';
  return Object.hasOwn(availabilityMessage, availability.reason) ? availabilityMessage[availability.reason] : 'Checkout unavailable. Choose an offline method or contact accounts.';
}

export function paymentLabel(row){return ({PAID:'Paid',WAIVED:'No payment due',PROCESSING:'Online payment pending',PARTIALLY_PAID:'Partially paid',AWAITING_CONFIRMATION:'Awaiting confirmation',UNPAID:'Unpaid'})[row.paymentStatus]||'Status unavailable — refresh';}
export function methodLockLabel(row){return ({SETTLED:'Payment method locked',ONLINE_PENDING:'Check payment status'})[row.methodLockReason]||'';}

export function canChooseMethod(row){return row.canChangeMethod===true&&Number.isInteger(row.balancePaise)&&row.balancePaise>0&& !['PAID','WAIVED','PROCESSING'].includes(row.paymentStatus);}

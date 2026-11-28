// Legacy compatibility is for historical records, not a hybrid academic setup.
export function effectiveAcademicMode(context) {
 if (!context) return null;
 const {academicMode,academicKind}=context;
 if (academicMode==='LEGACY') return ['SCHOOL','COACHING'].includes(academicKind)?academicKind:null;
 if (academicMode==='HYBRID') return ['SCHOOL','COACHING'].includes(academicKind)?'HYBRID':null;
 return academicMode===academicKind&&['SCHOOL','COACHING','COLLEGE'].includes(academicMode)?academicMode:null;
}
export function academicNavigationAllowed(context,key) {
 const mode=effectiveAcademicMode(context);
 if (['classes','sections'].includes(key)) return mode==='SCHOOL'||mode==='HYBRID';
 if (['courses','batches','learning'].includes(key)) return mode==='COACHING'||mode==='HYBRID';
 return true;
}

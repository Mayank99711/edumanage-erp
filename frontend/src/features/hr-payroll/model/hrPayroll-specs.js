import { f, lookup, student, employee } from '../../operations/model/field-descriptors.js';

export const hrPayrollSpecs = {
  leave:{label:'Leave requests',fields:[employee,f('startOn','Start date','date'),f('endOn','End date','date'),f('reason','Reason','textarea')]},
  salary:{label:'Salary plans',fields:[employee,f('basePaise','Basic salary (INR)','money'),f('allowancePaise','Allowances (INR)','money'),f('deductionPaise','Deductions (INR)','money'),f('effectiveMonth','Effective month','month')]},
  payroll:{label:'Payroll',fields:[employee,f('month','Payroll month','month')]}
};

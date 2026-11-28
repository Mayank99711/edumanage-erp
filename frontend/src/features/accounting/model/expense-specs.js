import { f, lookup, student, employee } from '../../operations/model/field-descriptors.js';

export const expenseSpecs = {
  expenses:{label:'Expenses',fields:[f('title','Expense title'),f('category','Expense category'),f('amountPaise','Amount (INR)','money'),f('expenseOn','Expense date','date')]}
};

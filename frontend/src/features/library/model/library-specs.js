import { f, lookup, student, employee } from '../../operations/model/field-descriptors.js';

export const librarySpecs = {
  titles:{label:'Book catalogue',fields:[f('title','Book title'),f('author','Author'),f('catalogCode','Catalogue code'),f('copies','Number of copies','number')]},
  loans:{label:'Book loans',fields:[lookup('titleId','Book','titles'),student,f('dueOn','Return due date','date')]}
};

import { f, lookup, student, employee } from '../../operations/model/field-descriptors.js';

export const communicationSpecs = {
  notices:{label:'Notices',fields:[f('title','Notice title'),f('body','Notice message','textarea'),f('audience','Audience','select',['ALL','STUDENTS','PARENTS','STAFF'])]}
};

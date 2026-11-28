import { f, lookup, student, employee } from '../../operations/model/field-descriptors.js';

export const certificateSpecs = {
  certificates:{label:'Certificates',fields:[student,f('title','Certificate title')]}
};

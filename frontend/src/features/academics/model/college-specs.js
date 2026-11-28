import { f, lookup, student, employee } from '../../operations/model/field-descriptors.js';

export const collegeSpecs = {
  departments:{label:'College departments',fields:[f('name','Department name'),f('code','Code')]},
  degrees:{label:'College degrees',fields:[lookup('departmentId','Department','departments'),f('name','Degree name'),f('code','Code'),f('semesterCount','Number of semesters','number')]},
  'semester-subjects':{label:'Semester curriculum',fields:[lookup('semesterId','Semester','semesters'),lookup('subjectId','Subject','subjects'),f('credits','Credits','number')]},
  semesters:{label:'College semesters',fields:[lookup('degreeId','Degree','degrees'),lookup('sessionId','Academic session','sessions'),f('number','Semester number','number'),f('startOn','Start date','date'),f('endOn','End date','date')]}
};

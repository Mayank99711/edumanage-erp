import { f, lookup, student, employee } from '../../operations/model/field-descriptors.js';

export const hostelSpecs = {
  rooms:{label:'Hostel rooms',fields:[f('building','Building'),f('roomNumber','Room number'),f('capacity','Beds','number')]},
  hostel:{label:'Hostel allocations',fields:[lookup('roomId','Room','rooms'),student]}
};

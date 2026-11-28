import { f, lookup, student, employee } from '../../operations/model/field-descriptors.js';

export const transportSpecs = {
  routes:{label:'Transport routes',fields:[f('name','Route name'),f('vehicleNumber','Vehicle number'),f('capacity','Seats','number'),f('pickupDetails','Pickup details','textarea')]},
  transport:{label:'Transport assignments',fields:[lookup('routeId','Route','routes'),student]}
};

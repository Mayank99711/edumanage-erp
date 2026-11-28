import {HttpError} from '../../shared/errors.js';
export const guardianKeys=['guardianName','guardianRelationship','guardianPhone','guardianEmail'];
export function guardianContact(input,{preserveMissing=false}={}){
 if(preserveMissing&&!guardianKeys.some(k=>Object.hasOwn(input,k)))return {};
 const values=Object.fromEntries(guardianKeys.map(k=>[k,typeof input[k]==='string'?input[k].trim():input[k]==null?'':null]));
 if(Object.values(values).includes(null))throw new HttpError(400,'VALIDATION_ERROR','Invalid guardian contact');
 if(!Object.values(values).some(Boolean))return Object.fromEntries(guardianKeys.map(k=>[k,null]));
 const {guardianName:name,guardianRelationship:relation,guardianPhone:phone,guardianEmail:email}=values;
 if(name.length<2||name.length>120||relation.length<2||relation.length>60||!/^[0-9+()\s-]{7,25}$/.test(phone)||phone.replace(/\D/g,'').length<7||email&&(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))throw new HttpError(400,'VALIDATION_ERROR','Provide guardian name, relationship and valid phone together; email is optional.');
 return {...values,guardianEmail:email?email.toLowerCase():null};
}

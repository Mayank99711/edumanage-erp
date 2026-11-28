import {HttpError} from '../../shared/errors.js';
export const DOCUMENT_LIMIT=5*1024*1024;
export const MAX_DOCUMENTS=8;
export const categories=['APPLICANT_PHOTO','ACADEMIC_RECORD','IDENTITY_PROOF','OTHER'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function applicationScope(instituteId,applicationId){
  if(!uuid.test(instituteId||'')||!uuid.test(applicationId||''))throw new HttpError(404,'NOT_FOUND','Application unavailable');
  return {id:applicationId,instituteId};
}
export function documentScope(instituteId,applicationId,documentId){
  applicationScope(instituteId,applicationId);
  if(!uuid.test(documentId||''))throw new HttpError(404,'NOT_FOUND','Document unavailable');
  return {id:documentId,applicationId,instituteId,removedAt:null};
}
export function requireEditable(application){
  if(!application)throw new HttpError(404,'NOT_FOUND','Application unavailable');
  if(!['PENDING','UNDER_REVIEW','ADDITIONAL_INFORMATION_REQUIRED'].includes(application.status))throw new HttpError(409,'APPLICATION_CLOSED','Documents can only be changed before the admission decision');
}
export function validateDocument(category,bytes){
  if(!categories.includes(category))throw new HttpError(400,'INVALID_CATEGORY','Choose a document category');
  if(!Buffer.isBuffer(bytes)||bytes.length<12||bytes.length>DOCUMENT_LIMIT)throw new HttpError(400,'INVALID_FILE','Select a supported file up to 5 MB');
  const format=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpg':bytes.subarray(0,5).toString()==='%PDF-'?'pdf':null;
  if(!format||category==='APPLICANT_PHOTO'&&format==='pdf')throw new HttpError(400,'INVALID_FILE','Choose JPEG or PNG for a photo; other documents may also be PDF');
  return format;
}
export function enforceCapacity(count){if(count>=MAX_DOCUMENTS)throw new HttpError(409,'DOCUMENT_LIMIT','Remove an existing attachment before adding another');}

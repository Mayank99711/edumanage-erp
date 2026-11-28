import {HttpError} from '../../shared/errors.js';
import {LEARNING_LIMIT} from '../../shared/storage/cloudinary.js';
export function validateDigitalPDF(bytes){if(!Buffer.isBuffer(bytes)||bytes.length<10||bytes.length>LEARNING_LIMIT||bytes.subarray(0,5).toString('ascii')!=='%PDF-'||!bytes.subarray(Math.max(0,bytes.length-2048)).includes(Buffer.from('%%EOF')))throw new HttpError(400,'INVALID_PDF','Select a PDF file up to 25 MB');}
export function learnerBookScope(instituteId){return {instituteId,active:true,digitalPublished:true,digitalKey:{not:null}};}
export function digitalAction(book,action){if(action==='PUBLISH'){if(!book.active||!book.digitalKey)throw new HttpError(409,'DIGITAL_LIBRARY_CONFLICT','Active catalogue record with uploaded PDF required');return {digitalPublished:true};}if(action==='WITHDRAW')return {digitalPublished:false};if(action==='DETACH')return {digitalPublished:false,digitalKey:null};throw new HttpError(400,'INVALID_ACTION','Unknown digital library action');}

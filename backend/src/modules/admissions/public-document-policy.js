import {isAbsolute,join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {HttpError} from '../../shared/errors.js';
import {validateDocument,DOCUMENT_LIMIT} from './document-policy.js';
const run=promisify(execFile);
export const publicDocumentFields={photo:'APPLICANT_PHOTO',academicRecord:'ACADEMIC_RECORD',identityProof:'IDENTITY_PROOF'};
export function scannerConfigured(env=process.env){return typeof env.ADMISSION_SCANNER_PATH==='string'&&isAbsolute(env.ADMISSION_SCANNER_PATH);}
export function publicDocumentsEnabled(env=process.env){return env.PUBLIC_ADMISSION_DOCUMENTS_ENABLED==='true'&&scannerConfigured(env);}
export function preparePublicDocuments(files){
 const docs=[];
 for(const [name,items] of Object.entries(files||{})){
  if(!Object.hasOwn(publicDocumentFields,name)||!Array.isArray(items)||items.length!==1)throw new HttpError(400,'INVALID_FILE','Choose at most one file per document category');
  const bytes=items[0].buffer,category=publicDocumentFields[name];
  docs.push({category,format:validateDocument(category,bytes),bytes});
 }
 return docs;
}
export async function scanAdmissionDocument(bytes,{env=process.env,execute=run}={}){
 if(!scannerConfigured(env))throw new HttpError(503,'SCANNER_UNAVAILABLE','Document screening is unavailable');
 if(!Buffer.isBuffer(bytes)||bytes.length<12||bytes.length>DOCUMENT_LIMIT)throw new HttpError(400,'INVALID_FILE','Invalid document size');
 const dir=await mkdtemp(join(tmpdir(),'edumanage-scan-'));
 try{
  const file=join(dir,'attachment');await writeFile(file,bytes,{mode:0o600,flag:'wx'});
  // ClamAV clamscan-compatible binary, no shell and no applicant-controlled arguments.
  try{await execute(env.ADMISSION_SCANNER_PATH,['--no-summary',file],{timeout:30000,maxBuffer:16384,windowsHide:true});}
  catch(e){if(e.code===1)throw new HttpError(400,'UNSAFE_FILE','Document failed safety screening');throw new HttpError(503,'SCANNER_UNAVAILABLE','Document screening is unavailable. Submit without attachments or try later');}
 }finally{await rm(dir,{recursive:true,force:true});}
}
export function parsePublicMultipart(req,res,next){
 if(!req.is('multipart/form-data'))return next();
 if(!publicDocumentsEnabled())return next(new HttpError(503,'DOCUMENT_UPLOAD_DISABLED','Public document upload is unavailable'));
 if(inFlight>=2)return next(new HttpError(429,'UPLOAD_BUSY','Upload service is busy. Try again shortly'));
 inFlight++;let released=false;const release=()=>{if(!released){released=true;inFlight--;}};
 res.once('finish',release);res.once('close',release);
 import('multer').then(({default:multer})=>{
  const parser=multer({storage:multer.memoryStorage(),limits:{fileSize:DOCUMENT_LIMIT,files:3,fields:1,fieldSize:16000,parts:4}}).fields(Object.keys(publicDocumentFields).map(name=>({name,maxCount:1})));
  parser(req,res,error=>{if(error)return next(new HttpError(error.code==='LIMIT_FILE_SIZE'?413:400,'INVALID_FILE','Select up to three supported documents, each no larger than 5 MB'));
   try{req.publicDocuments=preparePublicDocuments(req.files);req.body=JSON.parse(req.body?.application);next();}catch(e){next(e instanceof HttpError?e:new HttpError(400,'INVALID_JSON','Invalid application information'));}
  });
 }).catch(()=>next(new HttpError(503,'MEDIA_UNAVAILABLE','Upload service unavailable')));
}
let inFlight=0;

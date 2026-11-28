import {scannerConfigured,scanAdmissionDocument} from './public-document-policy.js';
import {rateLimit} from 'express-rate-limit';
import {randomUUID} from 'node:crypto';
import {HttpError} from '../../shared/errors.js';
import {requirePermission} from '../access/permissions.js';
import {cloudStorage} from '../../shared/storage/admission-cloudinary.js';
import {applicationScope,documentScope,requireEditable,validateDocument,enforceCapacity,DOCUMENT_LIMIT} from './document-policy.js';
const select={id:true,category:true,format:true,createdAt:true};
const application=async(db,req)=>{const row=await db.admissionApplication.findFirst({where:applicationScope(req.tenant.instituteId,req.params.id),select:{id:true,status:true}});if(!row)throw new HttpError(404,'NOT_FOUND','Application unavailable');return row;};
const scope=req=>({applicationId:req.params.id,instituteId:req.tenant.instituteId,removedAt:null});
const doc=async(db,req,fields)=>{const row=await db.admissionDocument.findFirst({where:documentScope(req.tenant.instituteId,req.params.id,req.params.documentId),select:fields});if(!row)throw new HttpError(404,'NOT_FOUND','Document unavailable');return row;};
const audit=(tx,req,action,entityId)=>tx.auditLog.create({data:{actorId:req.user.id,instituteId:req.tenant.instituteId,action,entityType:'AdmissionDocument',entityId,requestId:req.id}});
const uploadLimiter=rateLimit({windowMs:60000,limit:10,standardHeaders:true,legacyHeaders:false});
const downloadLimiter=rateLimit({windowMs:60000,limit:30,standardHeaders:true,legacyHeaders:false});
// Mounted after authentication, tenant membership, admin role and origin checks.
export function registerAdmissionDocumentRoutes(router,db){
  const base='/applications/:id/documents';
  router.get(base,requirePermission(db,'admissions.view'),async(req,res)=>{
    await application(db,req);const items=await db.admissionDocument.findMany({where:scope(req),select,orderBy:{createdAt:'desc'}});res.json({items});
  });
  router.post(base,requirePermission(db,'admissions.update'),uploadLimiter,async(req,res,next)=>{
    requireEditable(await application(db,req));enforceCapacity(await db.admissionDocument.count({where:scope(req)}));next();
  },async(req,res,next)=>{
    let multer;try{({default:multer}=await import('multer'));}catch{return next(new HttpError(503,'MEDIA_UNAVAILABLE','Upload service unavailable'));}
    multer({storage:multer.memoryStorage(),limits:{fileSize:DOCUMENT_LIMIT,files:1,fields:2,fieldSize:50,parts:4}}).single('document')(req,res,error=>error?next(new HttpError(error.code==='LIMIT_FILE_SIZE'?413:400,'INVALID_FILE','Select one document up to 5 MB')):next());
  },async(req,res)=>{
    if(req.body?.authorized!=='true')throw new HttpError(400,'AUTHORIZATION_REQUIRED','Confirm authorization to collect this document');
    const category=req.body?.category;const format=validateDocument(category,req.file?.buffer);
    if(scannerConfigured()||process.env.NODE_ENV==='production')await scanAdmissionDocument(req.file.buffer);
    const id=randomUUID();const instituteId=req.tenant.instituteId;const applicationId=req.params.id;
    const storageKey=await cloudStorage.upload({instituteId,recordId:id,kind:'admission-document',format,bytes:req.file.buffer});
    // A failed/ambiguous DB commit retains the private asset for audited cleanup.
    const data=await db.$transaction(async tx=>{
      requireEditable(await application(tx,req));enforceCapacity(await tx.admissionDocument.count({where:scope(req)}));
      const row=await tx.admissionDocument.create({data:{id,instituteId,applicationId,category,format,storageKey,uploadedBy:req.user.id},select});
      await audit(tx,req,'ADMISSION_DOCUMENT_UPLOADED',id);return row;
    },{isolationLevel:'Serializable'});res.status(201).json({data});
  });
  router.get(`${base}/:documentId/download`,requirePermission(db,'admissions.view'),downloadLimiter,async(req,res)=>{
    const row=await doc(db,req,{id:true,format:true,storageKey:true});
    const result=await cloudStorage.download({instituteId:req.tenant.instituteId,recordId:row.id,kind:'admission-document',key:row.storageKey});
    if(result.format!==row.format)throw new HttpError(503,'MEDIA_UNAVAILABLE','Document format mismatch');
    await audit(db,req,'ADMISSION_DOCUMENT_DOWNLOADED',row.id);
    res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Content-Disposition':`attachment; filename="admission-document.${row.format}"`});res.type('application/octet-stream').send(result.bytes);
  });
  router.delete(`${base}/:documentId`,requirePermission(db,'admissions.update'),async(req,res)=>{
    await db.$transaction(async tx=>{requireEditable(await application(tx,req));const row=await doc(tx,req,{id:true});const updated=await tx.admissionDocument.updateMany({where:documentScope(req.tenant.instituteId,req.params.id,row.id),data:{removedAt:new Date()}});if(updated.count!==1)throw new HttpError(409,'CONFLICT','Document changed; refresh');await audit(tx,req,'ADMISSION_DOCUMENT_REMOVED',row.id);},{isolationLevel:'Serializable'});res.status(204).end();
  });
}

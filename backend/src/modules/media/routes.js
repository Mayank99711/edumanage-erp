import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { HttpError } from '../../shared/errors.js';
import { requireAuth,requireTenantMembership,requireTenantRole } from '../access/authorization.js';
import { requirePermission } from '../access/permissions.js';
import { cloudStorage, imageFormat, IMAGE_LIMIT } from '../../shared/storage/cloudinary.js';
import {assertNewModuleRecord} from '../platform/institution-policy.js';
import { portalMediaScope } from './portal-policy.js';
const resources={book:{model:'libraryTitle',permission:'library'},student:{model:'studentEnrollment',permission:'students'},employee:{model:'employee',permission:'employees'},course:{model:'academicCourse',permission:'courses'},institute:{model:'institute',permission:'website'}};
const missing=()=>new HttpError(404,'MEDIA_NOT_FOUND','Record or image not available');
export function mediaScope(kind,recordId,instituteId){
  if(!Object.hasOwn(resources,kind)||!z.string().uuid().safeParse(recordId).success||!z.string().uuid().safeParse(instituteId).success)throw missing();
  if(kind==='institute'){if(recordId!==instituteId)throw missing();return {id:instituteId};}
  return {id:recordId,instituteId};
}
export function mediaRoutes(db,origin){
  const router=Router({mergeParams:true});
  router.use((req,res,next)=>{res.set('Cache-Control','no-store');if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('origin')!==origin)return next(new HttpError(403,'INVALID_ORIGIN','Request origin not allowed'));next();});
  router.use(requireAuth(db),requireTenantMembership(db));
  // Read-only delivery for verified portal users; admin mutation routes remain unchanged.
  router.get('/portal/:kind/:recordId/image',async(req,res,next)=>{
    try{const {kind,recordId}=req.params;const scope=portalMediaScope(req.tenant,req.user,kind,recordId);req.portalMedia=scope;
      if(scope.permission)return requirePermission(db,scope.permission)(req,res,next);
      next();}catch(error){next(error);}
  },async(req,res)=>{
    const {kind}=req.params;const {model,where}=req.portalMedia;
    const row=await db[model].findFirst({where,select:{id:true,mediaKey:true}});
    if(!row?.mediaKey)throw missing();
    const result=await cloudStorage.download({instituteId:req.tenant.instituteId,kind,recordId:row.id,key:row.mediaKey});
    if(!['jpg','png'].includes(result.format))throw missing();
    res.set('X-Content-Type-Options','nosniff');res.type(result.format==='jpg'?'image/jpeg':'image/png').send(result.bytes);
  });
  router.use(requireTenantRole('INSTITUTE_ADMIN'));
  const authorize=action=>async(req,res,next)=>{try{const {kind,recordId}=req.params;const where=mediaScope(kind,recordId,req.tenant.instituteId);req.media={kind,recordId,where,model:resources[kind].model};return requirePermission(db,`${resources[kind].permission}.${action}`)(req,res,next);}catch(error){next(error);}};
  const find=async(client,req)=>{const row=await client[req.media.model].findFirst({where:req.media.where,select:{id:true,mediaKey:true}});if(!row)throw missing();return row;};
  const limiter=rateLimit({windowMs:60000,limit:12,standardHeaders:true,legacyHeaders:false});
  router.get('/:kind/:recordId',authorize('view'),async(req,res)=>{const row=await find(db,req);res.json({data:{hasImage:!!row.mediaKey}});});
  router.get('/:kind/:recordId/image',authorize('view'),async(req,res)=>{const row=await find(db,req);if(!row.mediaKey)throw missing();const result=await cloudStorage.download({instituteId:req.tenant.instituteId,kind:req.media.kind,recordId:row.id,key:row.mediaKey});if(!['jpg','png'].includes(result.format))throw missing();res.type(result.format==='jpg'?'image/jpeg':'image/png').send(result.bytes);});
  router.put('/:kind/:recordId',authorize('update'),limiter,async(req,res,next)=>{await find(db,req);next();},async(req,res,next)=>{try{const {default:multer}=await import('multer');multer({storage:multer.memoryStorage(),limits:{fileSize:IMAGE_LIMIT,files:1,fields:0,parts:2}}).single('image')(req,res,error=>{if(error)return next(new HttpError(error.code==='LIMIT_FILE_SIZE'?413:400,'INVALID_FILE','Select one JPEG or PNG image up to 5 MB'));next();});}catch{next(new HttpError(503,'MEDIA_UNAVAILABLE','Upload service is unavailable'));}},async(req,res)=>{
    const format=imageFormat(req.file?.buffer);if(!format)throw new HttpError(400,'INVALID_FILE','Select a JPEG or PNG image up to 5 MB');
    const row=await find(db,req);if(req.media.kind==='book'&&!row.mediaKey)await assertNewModuleRecord(db,req.tenant.instituteId,'library');const key=await cloudStorage.upload({instituteId:req.tenant.instituteId,kind:req.media.kind,recordId:row.id,format,bytes:req.file.buffer});
    // Retain prior cloud assets until a separate audited cleanup; never delete on ambiguous commit.
    await db.$transaction(async tx=>{if(req.media.kind==='book'&&!row.mediaKey)await assertNewModuleRecord(tx,req.tenant.instituteId,'library');const changed=await tx[req.media.model].updateMany({where:{...req.media.where,mediaKey:row.mediaKey},data:{mediaKey:key}});if(changed.count!==1)throw new HttpError(409,'CONFLICT','Image changed. Refresh and retry.');await tx.auditLog.create({data:{actorId:req.user.id,instituteId:req.tenant.instituteId,action:'MEDIA_IMAGE_UPDATED',entityType:req.media.kind,entityId:row.id,requestId:req.id}});});
    res.json({message:'Image uploaded'});
  });
  router.delete('/:kind/:recordId',authorize('update'),async(req,res)=>{const row=await find(db,req);await db.$transaction(async tx=>{const changed=await tx[req.media.model].updateMany({where:{...req.media.where,mediaKey:row.mediaKey},data:{mediaKey:null}});if(changed.count!==1)throw new HttpError(409,'CONFLICT','Image changed. Refresh and retry.');await tx.auditLog.create({data:{actorId:req.user.id,instituteId:req.tenant.instituteId,action:'MEDIA_IMAGE_DETACHED',entityType:req.media.kind,entityId:row.id,requestId:req.id}});});res.status(204).end();});
  return router;
}

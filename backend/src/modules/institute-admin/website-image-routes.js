import {randomUUID} from 'node:crypto';
import {rateLimit} from 'express-rate-limit';
import {HttpError} from '../../shared/errors.js';
import {requirePermission} from '../access/permissions.js';
import {websiteImageFormat,websiteImageFolder,WEBSITE_IMAGE_LIMIT} from './website-image-policy.js';
import {publicImageUrl} from './website-policy.js';
const limiter=rateLimit({windowMs:60000,limit:8,standardHeaders:true,legacyHeaders:false});
// Only public-use photographs. Cloud URL is public immediately, even before website publication.
export function registerWebsiteImageRoutes(router,db){
 router.post('/website/images',requirePermission(db,'website.update'),requirePermission(db,'website.publish'),limiter,(req,res,next)=>{
  if(req.get('X-Public-Image-Consent')!=='yes')return next(new HttpError(400,'CONSENT_REQUIRED','Confirm that the image is approved for public internet access.'));
  next();
 },async(req,res,next)=>{
  try{const {default:multer}=await import('multer');multer({storage:multer.memoryStorage(),limits:{fileSize:WEBSITE_IMAGE_LIMIT,files:1,fields:0,parts:2}}).single('image')(req,res,err=>err?next(new HttpError(err.code==='LIMIT_FILE_SIZE'?413:400,'INVALID_FILE','Choose one JPEG or PNG up to 5 MB.')):next());}catch{next(new HttpError(503,'MEDIA_UNAVAILABLE','Image upload is unavailable.'));}
 },async(req,res)=>{
  const format=websiteImageFormat(req.file?.buffer);if(!format)throw new HttpError(400,'INVALID_FILE','Choose a valid JPEG or PNG image up to 5 MB.');
  const instituteId=req.tenant.instituteId,publicId=`${websiteImageFolder(instituteId)}/${randomUUID()}`;
  let uploaded;
  try{const {v2:cloudinary}=await import('cloudinary');
   if(process.env.CLOUDINARY_URL)cloudinary.config({secure:true});else if(process.env.CLOUDINARY_CLOUD_NAME&&process.env.CLOUDINARY_API_KEY&&process.env.CLOUDINARY_API_SECRET)cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET,secure:true});
   const config=cloudinary.config();if(!config.cloud_name||!config.api_key||!config.api_secret)throw new Error('Missing cloud configuration');
   uploaded=await new Promise((resolve,reject)=>{const stream=cloudinary.uploader.upload_stream({resource_type:'image',type:'upload',public_id:publicId,overwrite:false,format:'jpg',transformation:[{width:1800,height:1800,crop:'limit',quality:'auto',flags:'strip_profile'}],timeout:30000},(err,result)=>err?reject(err):resolve(result));stream.on('error',reject);stream.end(req.file.buffer);});
  }catch{throw new HttpError(503,'MEDIA_UNAVAILABLE','Image upload failed. Check the media configuration and retry.');}
  if(!uploaded||!publicImageUrl(uploaded.secure_url))throw new HttpError(503,'MEDIA_UNAVAILABLE','Image service returned an invalid URL.');
  await db.auditLog.create({data:{actorId:req.user.id,instituteId,action:'WEBSITE_PUBLIC_IMAGE_UPLOADED',entityType:'Institute',entityId:instituteId,requestId:req.id}});
  res.status(201).json({data:{url:uploaded.secure_url}});
 });
}

import { randomUUID } from 'node:crypto';
import { HttpError } from '../errors.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowed = new Set(['student','employee','course','institute','learning','book','digital-book']);
const extensions = { jpg: 'image', png: 'image', pdf: 'image', mp4: 'video' };
export const IMAGE_LIMIT = 5 * 1024 * 1024;
export const LEARNING_LIMIT = 25 * 1024 * 1024;
const unavailable = () => new HttpError(503,'MEDIA_UNAVAILABLE','Media storage is unavailable. Contact your administrator or retry later.');
export function imageFormat(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 16 || bytes.length > IMAGE_LIMIT) return null;
  if (bytes[0]===255 && bytes[1]===216 && bytes[2]===255) return 'jpg';
  if (bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  return null;
}
export function cloudReference({instituteId,kind,recordId,key}) {
  const match = /^cloud:([0-9a-f-]{36}):(jpg|png|pdf|mp4)$/i.exec(key || '');
  if (!uuid.test(instituteId) || !uuid.test(recordId) || !allowed.has(kind) || !match || !uuid.test(match[1])) throw new HttpError(404,'MEDIA_NOT_FOUND','Media not available');
  const format = match[2].toLowerCase();
  if ((kind === 'learning' && !['pdf','mp4'].includes(format)) || (kind === 'digital-book' && format!=='pdf') || (!['learning','digital-book'].includes(kind) && !['jpg','png'].includes(format))) throw new HttpError(404,'MEDIA_NOT_FOUND','Media not available');
  return { publicId: `education-erp/institutions/${instituteId}/${kind}/${recordId}/${match[1]}`, resourceType: extensions[format], format };
}
async function sdk() {
  const cloud_name=process.env.CLOUDINARY_CLOUD_NAME?.trim(), api_key=process.env.CLOUDINARY_API_KEY?.trim(), api_secret=process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloud_name || !api_key || !api_secret) throw unavailable();
  try { const {v2}=await import('cloudinary'); v2.config({cloud_name,api_key,api_secret,secure:true}); return v2; } catch { throw unavailable(); }
}
export function createCloudStorage({getSdk=sdk,fetchFile=fetch,makeId=randomUUID}={}) {
  return {
    async upload({instituteId,kind,recordId,format,bytes}) {
      if (!Object.hasOwn(extensions,format) || !Buffer.isBuffer(bytes) || !bytes.length || bytes.length>(['learning','digital-book'].includes(kind)?LEARNING_LIMIT:IMAGE_LIMIT)) throw new HttpError(400,'INVALID_FILE','Invalid file or file size');
      const key=`cloud:${makeId()}:${format}`;
      const ref=cloudReference({instituteId,kind,recordId,key});
      const client=await getSdk();
      try {
        const result=await new Promise((resolve,reject)=>{
          const stream=client.uploader.upload_stream({public_id:ref.publicId,resource_type:ref.resourceType,type:'authenticated',format:ref.format,overwrite:false,unique_filename:false,timeout:120000},(error,value)=>error?reject(error):resolve(value));
          stream.on('error',reject); stream.end(bytes);
        });
        if(result?.public_id!==ref.publicId || result?.type!=='authenticated' || result?.resource_type!==ref.resourceType || result?.format!==ref.format) throw unavailable();
        return key;
      } catch { throw unavailable(); }
    },
    async download({instituteId,kind,recordId,key}) {
      const ref=cloudReference({instituteId,kind,recordId,key});
      const client=await getSdk();
      try {
        const url=client.utils.private_download_url(ref.publicId,ref.format,{resource_type:ref.resourceType,type:'authenticated',expires_at:Math.floor(Date.now()/1000)+120,attachment:false});
        const parsed=new URL(url);
        if(parsed.protocol!=='https:' || parsed.hostname!=='api.cloudinary.com' || parsed.port || parsed.username || parsed.password) throw unavailable();
        const result=await fetchFile(url,{redirect:'error',signal:AbortSignal.timeout(120000)});
        if(!result.ok || !result.body) throw unavailable();
        const chunks=[]; let size=0; const limit=['learning','digital-book'].includes(kind)?LEARNING_LIMIT:IMAGE_LIMIT;
        for await(const part of result.body){size+=part.length;if(size>limit)throw unavailable();chunks.push(Buffer.from(part));}
        if(!size)throw unavailable();
        return {bytes:Buffer.concat(chunks,size),format:ref.format};
      } catch { throw unavailable(); }
    }
  };
}
export const cloudStorage=createCloudStorage();
export function useCloudLearning() {
  const value=process.env.LMS_STORAGE_PROVIDER || 'local';
  if(!['local','cloudinary'].includes(value))throw unavailable();
  return value==='cloudinary';
}

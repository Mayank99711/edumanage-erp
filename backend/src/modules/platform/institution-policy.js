import {HttpError} from '../../shared/errors.js';
import {academicKind} from '../operations/policy.js';
export const optionalModules=['library','transport','hostel','leave','payroll','expenses','communication','certificates'];
export const academicModes=['LEGACY','SCHOOL','COACHING','COLLEGE','HYBRID'];
const denied=(code,msg)=>new HttpError(403,code,msg);
export const utcIndiaDay=(now=new Date())=>new Date(new Date(+now+330*60000).toISOString().slice(0,10)+'T00:00:00.000Z');
export function validateMode(kind,mode,counts){
 if(!academicModes.includes(mode))throw new HttpError(400,'INVALID_MODE','Unknown academic mode');
 if(mode!=='COLLEGE'&&counts.collegeAdmissions>0)throw new HttpError(409,'ACADEMIC_DATA_CONFLICT','College admission history must be preserved in College mode');
 if(mode==='LEGACY')return;
 if(kind!==mode&&!(mode==='HYBRID'&&['SCHOOL','COACHING'].includes(kind)))throw denied('TYPE_MISMATCH','Academic mode must match the institution type');
 if((['SCHOOL','COLLEGE'].includes(mode)&&counts.courses>0)||(['COACHING','COLLEGE'].includes(mode)&&counts.classes>0))throw new HttpError(409,'ACADEMIC_DATA_CONFLICT','Existing academic records conflict with this mode. Preserve legacy or select an eligible hybrid mode.');
}
export function assertAcademicResource(mode,resource){
 if(mode==='LEGACY'||mode==='HYBRID')return;
 if((['classes','sections'].includes(resource)&&mode!=='SCHOOL')||(['courses','batches'].includes(resource)&&mode!=='COACHING'))throw denied('ACADEMIC_MODE_DENIED','This academic resource is not available in the configured institution mode');
}
export function assertAdmissionMode(mode,input){
 const selected=[input.classId,input.courseId,input.collegeSemesterId].filter(Boolean);
 if(selected.length!==1)throw new HttpError(400,'INVALID_PROGRAM','Select exactly one class, course or college semester');
 if(input.collegeSemesterId){if(mode!=='COLLEGE')throw denied('COLLEGE_ONLY','Select College academic mode before accepting college admissions');return;}
 if(mode==='COLLEGE')throw denied('COLLEGE_PROGRAM_REQUIRED','Select a college degree and semester');
 assertAcademicResource(mode,input.classId?'classes':'courses');
}
export function checkModuleKeys(keys){if(!Array.isArray(keys)||new Set(keys).size!==keys.length||keys.some(k=>!optionalModules.includes(k)))throw new HttpError(400,'INVALID_MODULES','Select valid, unique optional modules');return keys;}
export function moduleAllowed(mode,subscription,key,now=new Date()){
 if(!optionalModules.includes(key))return true;
 if(mode==='UNRESTRICTED')return true;
 const day=utcIndiaDay(now);
 return mode==='SUBSCRIPTION'&&subscription?.status==='ACTIVE'&&+subscription.startOn<=+day&&+subscription.endOn>=+day&&Array.isArray(subscription.moduleKeys)&&subscription.moduleKeys.includes(key);
}
export async function institutionPolicy(db,instituteId){
 const i=await db.institute.findUnique({where:{id:instituteId},select:{id:true,academicMode:true,moduleAccessMode:true,type:{select:{slug:true}}}});
 if(!i)throw new HttpError(404,'NOT_FOUND','Institution not found');
 return {...i,academicKind:academicKind(i.type.slug)};
}
export async function activeSubscription(db,instituteId,now=new Date()){
 const day=utcIndiaDay(now);return db.instituteSubscription.findFirst({where:{instituteId,status:'ACTIVE',startOn:{lte:day},endOn:{gte:day}},orderBy:{createdAt:'desc'}});
}
export async function assertNewModuleRecord(db,instituteId,key){
 if(!optionalModules.includes(key))return;
 const i=await institutionPolicy(db,instituteId);
 if(i.moduleAccessMode==='UNRESTRICTED')return;
 const subscription=await activeSubscription(db,instituteId);
 if(!moduleAllowed(i.moduleAccessMode,subscription,key))throw denied('MODULE_NOT_ENTITLED','New records for this module require an active subscription with this module included. Existing records remain accessible.');
}

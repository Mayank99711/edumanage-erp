import {Router} from 'express';
import {rateLimit} from 'express-rate-limit';
import {z} from 'zod';
import {HttpError} from '../../shared/errors.js';
import {requireAuth,requireTenantMembership,requireTenantRole} from '../access/authorization.js';
import {requirePermission} from '../access/permissions.js';
import {verified} from '../attendance/checkin-policy.js';
import {enrollmentScope} from '../media/portal-policy.js';
import {assertNewModuleRecord} from '../platform/institution-policy.js';
import {cloudStorage,LEARNING_LIMIT} from '../../shared/storage/cloudinary.js';
import {validateDigitalPDF,learnerBookScope,digitalAction} from './digital-policy.js';
const id=z.string().uuid(),version=z.number().int().nonnegative();
const missing=()=>new HttpError(404,'NOT_FOUND','Digital book not available');
const conflict=()=>new HttpError(409,'CONFLICT','Book changed. Refresh and retry.');
function parse(schema,v){const r=schema.safeParse(v);if(!r.success)throw new HttpError(400,'INVALID_INPUT','Check the required digital book fields');return r.data;}
const safeSelect={id:true,title:true,author:true,catalogCode:true,description:true,digitalPublished:true};
export function digitalLibraryRoutes(db,origin){
 const r=Router({mergeParams:true});r.use((req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('Origin')!==origin)return next(new HttpError(403,'ORIGIN_DENIED','Request origin not allowed'));next();});r.use(requireAuth(db),requireTenantMembership(db));r.use((req,res,next)=>{verified(req.tenant,req.user);next();});
 const tenant=req=>req.tenant.instituteId;
 const admin=requireTenantRole('INSTITUTE_ADMIN'),student=requireTenantRole('STUDENT'),view=requirePermission(db,'library.view'),update=requirePermission(db,'library.update');
 const learner=async(req,res,next)=>{await assertNewModuleRecord(db,tenant(req),'library');if(!await db.studentEnrollment.findFirst({where:enrollmentScope(req.tenant,req.user.id),select:{id:true}}))throw missing();next();};
 const key=req=>parse(id,req.params.id);
 const find=async(tx,req)=>{const b=await tx.libraryTitle.findFirst({where:{instituteId:tenant(req),id:key(req)}});if(!b)throw missing();return b;};
 const limit=rateLimit({windowMs:60000,limit:12,standardHeaders:true,legacyHeaders:false});
 async function deliver(req,res,where){const b=await db.libraryTitle.findFirst({where:{...where,id:key(req)},select:{id:true,digitalKey:true}});if(!b?.digitalKey)throw missing();const result=await cloudStorage.download({instituteId:tenant(req),kind:'digital-book',recordId:b.id,key:b.digitalKey});validateDigitalPDF(result.bytes);res.set('Content-Security-Policy',"default-src 'none'; sandbox");res.attachment('library-book.pdf').type('application/pdf').send(result.bytes);}
 r.get('/catalogue',student,learner,async(req,res)=>{const q=parse(z.object({page:z.coerce.number().int().min(1).max(10000).default(1),search:z.string().trim().max(150).default('')}).strict(),req.query);const where={...learnerBookScope(tenant(req)),...(q.search?{OR:['title','author','catalogCode'].map(f=>({[f]:{contains:q.search,mode:'insensitive'}}))}:{})};const [items,total]=await db.$transaction([db.libraryTitle.findMany({where,select:safeSelect,skip:(q.page-1)*25,take:25,orderBy:[{title:'asc'},{id:'asc'}]}),db.libraryTitle.count({where})]);res.json({items,total});});
 r.get('/catalogue/:id/pdf',student,learner,limit,(req,res)=>deliver(req,res,learnerBookScope(tenant(req))));
 r.get('/books/:id',admin,view,async(req,res)=>{const b=await find(db,req);res.json({id:b.id,title:b.title,active:b.active,version:b.version,hasPDF:!!b.digitalKey,published:b.digitalPublished});});
 r.get('/books/:id/pdf',admin,view,limit,(req,res)=>deliver(req,res,{instituteId:tenant(req)}));
 async function save(req,b,data,action){await db.$transaction(async tx=>{if(action==='UPLOAD'||action==='PUBLISH')await assertNewModuleRecord(tx,tenant(req),'library');const result=await tx.libraryTitle.updateMany({where:{id:b.id,instituteId:tenant(req),version:b.version},data:{...data,version:{increment:1}}});if(result.count!==1)throw conflict();await tx.auditLog.create({data:{instituteId:tenant(req),actorId:req.user.id,requestId:req.id,action:`DIGITAL_LIBRARY_${action}`,entityType:'LibraryTitle',entityId:b.id}});});}
 r.put('/books/:id/pdf',admin,update,limit,async(req,res,next)=>{await assertNewModuleRecord(db,tenant(req),'library');const b=await find(db,req);if(!b.active)throw conflict();next();},async(req,res,next)=>{const {default:multer}=await import('multer');multer({storage:multer.memoryStorage(),limits:{fileSize:LEARNING_LIMIT,files:1,fields:2,parts:4,fieldSize:128}}).single('pdf')(req,res,e=>e?next(new HttpError(e.code==='LIMIT_FILE_SIZE'?413:400,'INVALID_PDF','Select one PDF up to 25 MB')):next());},async(req,res)=>{const body=parse(z.object({version:z.coerce.number().int().nonnegative(),rights:z.literal('CONFIRMED')}).strict(),req.body),b=await find(db,req);if(b.version!==body.version||!b.active)throw conflict();validateDigitalPDF(req.file?.buffer);const digitalKey=await cloudStorage.upload({instituteId:tenant(req),kind:'digital-book',recordId:b.id,format:'pdf',bytes:req.file.buffer});await save(req,b,{digitalKey,digitalPublished:false},'UPLOAD');res.json({message:'PDF uploaded privately; publish after reviewing rights and content'});});
 r.post('/books/:id/action',admin,update,async(req,res)=>{const body=parse(z.object({version,action:z.enum(['PUBLISH','WITHDRAW','DETACH']),rights:z.boolean().optional()}).strict(),req.body),b=await find(db,req);if(body.version!==b.version)throw conflict();if(body.action==='PUBLISH'&&body.rights!==true)throw new HttpError(400,'RIGHTS_REQUIRED','Confirm authorization to distribute this PDF');await save(req,b,digitalAction(b,body.action),body.action);res.json({message:'Digital book updated'});});return r;
}

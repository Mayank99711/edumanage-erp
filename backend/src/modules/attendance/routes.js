import {validateRosterFilters} from './reviewer-groups.js';
import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../../shared/errors.js';
import { requireAuth,requireTenantMembership,requireTenantRole } from '../access/authorization.js';
import { requirePermission } from '../access/permissions.js';
import { installCheckinRoutes } from './checkin-routes.js';
import { statuses,parseDay,markDay,rosterScope,historyScope,checkRevision,attendanceSummary } from './policy.js';
const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res)).catch(next);
const uuid=z.string().uuid();
const pagination={page:z.coerce.number().int().min(1).max(10000).default(1),limit:z.coerce.number().int().min(1).max(100).default(30)};
const rosterQuery=z.object({...pagination,day:z.string(),search:z.string().trim().max(100).optional(),sectionId:uuid.optional(),batchId:uuid.optional(),collegeSemesterId:uuid.optional(),sessionId:uuid.optional(),branchId:uuid.optional(),groupType:z.enum(['section','batch','semester']).optional()}).strict();
const historyQuery=z.object({...pagination,from:z.string(),to:z.string()}).strict();
const markSchema=z.object({day:z.string(),status:z.enum(statuses),remarks:z.string().trim().max(500).optional(),version:z.number().int().min(0)}).strict();
const definitions={students:{roster:'studentEnrollment',record:'studentAttendance',fk:'enrollmentId',select:{id:true,studentCode:true,student:{select:{fullName:true}},academicClass:{select:{name:true}},section:{select:{name:true}},course:{select:{name:true}},batch:{select:{name:true}},collegeSemester:{select:{number:true,degree:{select:{name:true}}}},session:{select:{name:true}}}},employees:{roster:'employee',record:'employeeAttendance',fk:'employeeId',select:{id:true,employeeCode:true,department:true,designation:true,branch:{select:{name:true}},membership:{select:{user:{select:{fullName:true}}}}}}};
const attendanceFields={id:true,day:true,status:true,remarks:true,version:true,updatedAt:true};
function def(kind){if(!Object.hasOwn(definitions,kind))throw new HttpError(404,'NOT_FOUND','Attendance roster not found');return definitions[kind];}
function parse(schema,input){const result=schema.safeParse(input);if(!result.success)throw new HttpError(400,'VALIDATION_ERROR','Invalid attendance input');return result.data;}
const meta=(total,page,limit)=>({total,page,limit,totalPages:Math.ceil(total/limit)});
export function attendanceRoutes(db,origin){
 const router=Router({mergeParams:true});
 router.use((req,res,next)=>{res.set('Cache-Control','no-store');if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('Origin')!==origin)return next(new HttpError(403,'ORIGIN_DENIED','Request origin not allowed'));next();});
 router.use(requireAuth(db),requireTenantMembership(db));
 installCheckinRoutes(router,db);
 const admin=requireTenantRole('INSTITUTE_ADMIN');
 router.get('/roster/:kind',admin,requirePermission(db,'attendance.view'),wrap(async(req,res)=>{
  const kind=req.params.kind,d=def(kind),q=parse(rosterQuery,req.query),day=markDay(q.day);
  validateRosterFilters(kind,q);
  const where=rosterScope(req.tenant,kind,day,q);if(q.search){const contains={contains:q.search,mode:'insensitive'};where.AND=[{OR:kind==='students'?[{studentCode:contains},{student:{fullName:contains}}]:[{employeeCode:contains},{membership:{user:{fullName:contains}}},{department:contains}]}];}
  const [items,total]=await db.$transaction([db[d.roster].findMany({where,select:{...d.select,attendance:{where:{day},select:attendanceFields}},orderBy:{id:'asc'},skip:(q.page-1)*q.limit,take:q.limit}),db[d.roster].count({where})]);
  res.json({items,meta:meta(total,q.page,q.limit)});
 }));
 // Require both create and update because this endpoint supports initial marks and corrections.
 router.put('/roster/:kind/:id',admin,requirePermission(db,'attendance.create'),requirePermission(db,'attendance.update'),wrap(async(req,res)=>{
  const kind=req.params.kind,d=def(kind),id=parse(uuid,req.params.id),input=parse(markSchema,req.body),day=markDay(input.day),{instituteId}=req.tenant;
  try{const data=await db.$transaction(async tx=>{
   const target=await tx[d.roster].findFirst({where:{...rosterScope(req.tenant,kind,day),id},select:{id:true}});if(!target)throw new HttpError(404,'NOT_FOUND','Eligible roster record not found');
   const where={instituteId,[d.fk]:id,day};const existing=await tx[d.record].findFirst({where,select:attendanceFields});checkRevision(existing,input.version,input.remarks);
   const values={status:input.status,remarks:input.remarks||null};let record;
   if(existing){const changed=await tx[d.record].updateMany({where:{...where,version:input.version},data:{...values,version:{increment:1}}});if(changed.count!==1)throw new HttpError(409,'ATTENDANCE_CONFLICT','Refresh before saving');record=await tx[d.record].findFirst({where,select:attendanceFields});}
   else record=await tx[d.record].create({data:{...where,...values},select:attendanceFields});
   await tx.auditLog.create({data:{actorId:req.user.id,instituteId,action:existing?'ATTENDANCE_CORRECTED':'ATTENDANCE_MARKED',entityType:d.record,entityId:record.id,requestId:req.id,metadata:{day:input.day,targetId:id,previousStatus:existing?.status??null,status:input.status,remarks:input.remarks??null}}});return record;
  },{isolationLevel:'Serializable'});res.json({data});}catch(error){if(['P2002','P2034'].includes(error.code))throw new HttpError(409,'ATTENDANCE_CONFLICT','Concurrent update. Refresh before saving.');throw error;}
 }));
 router.get('/history/:kind',wrap(async(req,res)=>{
  const kind=req.params.kind,d=def(kind),q=parse(historyQuery,req.query),from=parseDay(q.from),to=parseDay(q.to);
  if(to<from||+to-+from>366*86400000)throw new HttpError(400,'VALIDATION_ERROR','Choose a date range of at most 367 days');
  const where={...historyScope(req.tenant,req.user,kind),day:{gte:from,lte:to}};const target=kind==='students'?'enrollment':'employee';
  const [items,total,counts]=await db.$transaction([db[d.record].findMany({where,select:{...attendanceFields,[target]:{select:d.select}},orderBy:[{day:'desc'},{id:'asc'}],skip:(q.page-1)*q.limit,take:q.limit}),db[d.record].count({where}),db[d.record].groupBy({by:['status'],where,_count:{_all:true}})]);
  res.json({items:items.map(({remarks,...item})=>item),meta:meta(total,q.page,q.limit),summary:attendanceSummary(counts)});
 }));
 return router;
}

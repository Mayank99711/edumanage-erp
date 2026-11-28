import {reviewerGroup} from './reviewer-groups.js';
import {z} from 'zod';
import {HttpError} from '../../shared/errors.js';
import {requireTenantRole} from '../access/authorization.js';
import {requirePermission} from '../access/permissions.js';
import {parseDay} from './policy.js';
import {instituteDay,selfScope,reviewerScope,employeeScope,verified,submitCheckin,reviewCheckin,conflict} from './checkin-policy.js';
const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res)).catch(next);
const uuid=z.string().uuid();
const parse=(schema,value)=>{const result=schema.safeParse(value);if(!result.success)throw new HttpError(400,'VALIDATION_ERROR','Invalid attendance input');return result.data;};
const limit=z.coerce.number().int().min(1).max(100).default(20),page=z.coerce.number().int().min(1).max(10000).default(1);
const meta=(total,p,l)=>({total,page:p,limit:l,totalPages:Math.ceil(total/l)});
const enrollmentSelect={id:true,studentCode:true,student:{select:{fullName:true}},academicClass:{select:{name:true}},section:{select:{name:true}},course:{select:{name:true}},batch:{select:{name:true}},collegeSemester:{select:{number:true,degree:{select:{name:true}}}},session:{select:{name:true}}};
const requestSelect={id:true,day:true,state:true,submittedAt:true,reviewedAt:true,reviewRemarks:true,enrollment:{select:enrollmentSelect}};
const assignmentSelect={id:true,collegeSemester:{select:{id:true,number:true,degree:{select:{name:true}},session:{select:{name:true}}}},section:{select:{id:true,name:true,academicClass:{select:{name:true}}}},batch:{select:{id:true,name:true,course:{select:{name:true}}}},employee:{select:{id:true,employeeCode:true,membership:{select:{user:{select:{fullName:true}}}}}}};
const assignmentInput=z.object({employeeId:uuid,groupType:z.enum(['section','batch','semester']),groupId:uuid}).strict();
const reviewInput=z.object({decision:z.enum(['APPROVE','REJECT']),status:z.enum(['PRESENT','LATE']).optional(),remarks:z.string().trim().min(3).max(500)}).strict();
async function serial(db,fn){try{return await db.$transaction(fn,{isolationLevel:'Serializable'});}catch(e){if(['P2002','P2034'].includes(e.code))throw conflict('Concurrent update or duplicate request. Refresh and retry.');throw e;}}
export function installCheckinRoutes(router,db){
 const admin=requireTenantRole('INSTITUTE_ADMIN'),staff=requireTenantRole('INSTITUTE_ADMIN','EMPLOYEE','TEACHER'),student=requireTenantRole('STUDENT');
 router.get('/checkins/today',student,wrap(async(req,res)=>{
  const today=instituteDay(),day=parseDay(today);
  const items=await db.studentEnrollment.findMany({where:selfScope(req.tenant,req.user,day),select:{...enrollmentSelect,checkins:{where:{day},select:{id:true,state:true,submittedAt:true,reviewRemarks:true}},attendance:{where:{day},select:{status:true}}},orderBy:{id:'asc'}});res.json({day:today,items});
 }));
 router.post('/checkins',student,wrap(async(req,res)=>{const {enrollmentId}=parse(z.object({enrollmentId:uuid}).strict(),req.body);const record=await serial(db,tx=>submitCheckin(tx,req.tenant,req.user,enrollmentId,req.id));res.status(201).json({data:{id:record.id,state:record.state,day:record.day}});}));
 router.get('/checkins/review',staff,requirePermission(db,'attendance.view'),requirePermission(db,'attendance.approve'),wrap(async(req,res)=>{
  const q=parse(z.object({page,limit,state:z.enum(['PENDING','APPROVED','REJECTED','ALL']).default('PENDING'),day:z.string().optional()}).strict(),req.query);const where={...reviewerScope(req.tenant,req.user),...(q.state==='ALL'?{}:{state:q.state}),...(q.day?{day:parseDay(q.day)}:{})};
  const [items,total]=await db.$transaction([db.attendanceCheckin.findMany({where,select:requestSelect,orderBy:[{submittedAt:'desc'},{id:'asc'}],skip:(q.page-1)*q.limit,take:q.limit}),db.attendanceCheckin.count({where})]);res.json({items,meta:meta(total,q.page,q.limit)});
 }));
 router.post('/checkins/:id/review',staff,requirePermission(db,'attendance.view'),requirePermission(db,'attendance.approve'),wrap(async(req,res)=>{const id=parse(uuid,req.params.id),input=parse(reviewInput,req.body);const data=await serial(db,tx=>reviewCheckin(tx,req.tenant,req.user,id,input,req.id));res.json({data});}));
 // Semester lookup has the attendance permission, not an unrelated timetable permission.
 router.get('/reviewer-semesters',admin,requirePermission(db,'attendance.view'),wrap(async(req,res)=>{verified(req.tenant,req.user);const q=parse(z.object({page,limit}).strict(),req.query);const {where}=reviewerGroup('semester',req.tenant.instituteId);const [items,total]=await db.$transaction([db.collegeSemester.findMany({where,select:{id:true,number:true,degree:{select:{name:true,code:true}},session:{select:{name:true}}},orderBy:[{number:'asc'},{id:'asc'}],skip:(q.page-1)*q.limit,take:q.limit}),db.collegeSemester.count({where})]);res.json({items:items.map(s=>({id:s.id,name:`${s.degree.name} · Semester ${s.number}`,code:s.session.name})),meta:meta(total,q.page,q.limit)});}));
 router.get('/my-reviewer-assignments',staff,requirePermission(db,'attendance.view'),requirePermission(db,'attendance.approve'),wrap(async(req,res)=>{verified(req.tenant,req.user);if(req.tenant.role==='INSTITUTE_ADMIN')throw new HttpError(403,'FORBIDDEN','Employee workspace required');const q=parse(z.object({page,limit}).strict(),req.query);const where={instituteId:req.tenant.instituteId,employee:employeeScope(req.tenant,req.user)};const [items,total]=await db.$transaction([db.attendanceReviewer.findMany({where,select:assignmentSelect,orderBy:{id:'asc'},skip:(q.page-1)*q.limit,take:q.limit}),db.attendanceReviewer.count({where})]);res.json({items,meta:meta(total,q.page,q.limit)});}));
 // Explicit group assignments, not unrestricted staff access. Admin can revoke at any time.
 router.get('/reviewers',admin,requirePermission(db,'attendance.view'),wrap(async(req,res)=>{verified(req.tenant,req.user);const q=parse(z.object({page,limit}).strict(),req.query),where={instituteId:req.tenant.instituteId};const [items,total]=await db.$transaction([db.attendanceReviewer.findMany({where,select:assignmentSelect,orderBy:{id:'asc'},skip:(q.page-1)*q.limit,take:q.limit}),db.attendanceReviewer.count({where})]);res.json({items,meta:meta(total,q.page,q.limit)});}));
 router.post('/reviewers',admin,requirePermission(db,'attendance.approve'),wrap(async(req,res)=>{verified(req.tenant,req.user);const input=parse(assignmentInput,req.body),instituteId=req.tenant.instituteId;const record=await serial(db,async tx=>{
  const employee=await tx.employee.findFirst({where:{id:input.employeeId,instituteId,active:true,membership:{status:'ACTIVE',user:{status:'ACTIVE',emailVerifiedAt:{not:null}}},OR:[{branchId:null},{branch:{active:true}}]},select:{id:true,membershipId:true}});
  const {model,field,where:groupWhere}=reviewerGroup(input.groupType,instituteId,input.groupId);
  const group=await tx[model].findFirst({where:groupWhere,select:{id:true}});if(!employee||!group)throw new HttpError(404,'NOT_FOUND','Active employee or group not found');
  for(const code of ['attendance.view','attendance.approve']){const grant=await tx.membershipRole.findFirst({where:{instituteId,membershipId:employee.membershipId,role:{instituteId,active:true,permissions:{some:{permission:{code}}}}},select:{id:true}});if(!grant)throw new HttpError(400,'VALIDATION_ERROR','Employee needs attendance.view and attendance.approve permissions.');}
  const where={instituteId,employeeId:employee.id,[field]:group.id};if(await tx.attendanceReviewer.findFirst({where}))throw conflict('This reviewer is already assigned.');
  const created=await tx.attendanceReviewer.create({data:where,select:assignmentSelect});await tx.auditLog.create({data:{actorId:req.user.id,instituteId,action:'ATTENDANCE_REVIEWER_ASSIGNED',entityType:'AttendanceReviewer',entityId:created.id,requestId:req.id,metadata:where}});return created;
 });res.status(201).json({data:record});}));
 router.delete('/reviewers/:id',admin,requirePermission(db,'attendance.approve'),wrap(async(req,res)=>{verified(req.tenant,req.user);const id=parse(uuid,req.params.id),instituteId=req.tenant.instituteId;await serial(db,async tx=>{const existing=await tx.attendanceReviewer.findFirst({where:{id,instituteId}});if(!existing)throw new HttpError(404,'NOT_FOUND','Assignment not found');const removed=await tx.attendanceReviewer.deleteMany({where:{id,instituteId}});if(removed.count!==1)throw conflict('Assignment already removed.');await tx.auditLog.create({data:{actorId:req.user.id,instituteId,action:'ATTENDANCE_REVIEWER_REMOVED',entityType:'AttendanceReviewer',entityId:id,requestId:req.id,metadata:{employeeId:existing.employeeId,sectionId:existing.sectionId,batchId:existing.batchId,collegeSemesterId:existing.collegeSemesterId}}});});res.json({message:'Reviewer assignment removed'});}));
}

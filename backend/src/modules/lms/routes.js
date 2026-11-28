import {assertNewCourseContent,canAddCourseContent} from './academic-mode.js';
import { cloudStorage, useCloudLearning } from "../../shared/storage/cloudinary.js";
import { Router, raw } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { HttpError } from "../../shared/errors.js";
import { requireAuth, requireTenantMembership, requireTenantRole } from "../access/authorization.js";
import { requirePermission } from "../access/permissions.js";
import { courseScope, isStaff, materialReady, safeResourceUrl, validFile } from "./policy.js";

const id = z.string().uuid();
const title = z.string().trim().min(2).max(160);
const description = z.string().trim().max(2000).nullable().optional();
const position = z.number().int().min(1).max(10000);
const moduleSchema = z.object({ title, description, position }).strict();
const materialSchema = z.object({ title, description, position, type: z.enum(["TEXT", "LINK", "PDF", "VIDEO"]), textContent: z.string().trim().max(20000).nullable().optional(), externalUrl: z.string().max(2000).refine(safeResourceUrl, "Use a valid HTTPS URL").nullable().optional() }).strict().refine(v => (v.type === "TEXT" ? Boolean(v.textContent) : !v.textContent) && (v.type === "LINK" ? Boolean(v.externalUrl) : !v.externalUrl), "Provide content matching the selected material type");
const editSchema = materialSchema;
const query = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1), search: z.string().trim().max(100).default("") }).strict();
function parse(schema, value) { const r = schema.safeParse(value); if (!r.success) throw new HttpError(400, "VALIDATION_ERROR", r.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; ")); return r.data; }
const missing = () => new HttpError(404, "NOT_FOUND", "Course or learning material not available");
const order = [{ position: "asc" }, { id: "asc" }];
const publicMaterial = { id: true, title: true, description: true, type: true, position: true, published: true, textContent: true, externalUrl: true, fileSize: true };
const courseSelect = { mediaKey: true, id: true, name: true, code: true, description: true, durationDays: true, category: { select: { name: true, id: true } } };
const employeeSelect = { id: true, employeeCode: true, designation: true, department: true, membership: { select: { user: { select: { fullName: true } } } } };
const storage = () => path.resolve(process.env.LMS_STORAGE_DIR || ".private-learning-files");
const verified = (req, res, next) => (req.tenant.role === "INSTITUTE_ADMIN" || req.user.emailVerifiedAt) ? next() : next(new HttpError(403, "EMAIL_NOT_VERIFIED", "Verify your account first"));
async function audit(tx, req, action, entityId, entityType = "LearningMaterial") { await tx.auditLog.create({ data: { actorId: req.user.id, instituteId: req.tenant.instituteId, action, entityId, entityType, requestId: req.id } }); }
function scope(req) { return courseScope(req.tenant, req.user.id); }
async function course(db, req) { const record = await db.academicCourse.findFirst({ where: { ...scope(req), id: parse(id, req.params.courseId) }, select: courseSelect }); if (!record) throw missing(); return record; }
async function moduleRecord(db, req) { const record = await db.curriculumModule.findFirst({ where: { id: parse(id, req.params.moduleId), instituteId: req.tenant.instituteId, active: true, courseId: parse(id, req.params.courseId), course: scope(req) } }); if (!record) throw missing(); return record; }
async function materialRecord(db, req, student = false) { const record = await db.learningMaterial.findFirst({ where: { id: parse(id, req.params.materialId), instituteId: req.tenant.instituteId, active: true, ...(student ? { published: true } : {}), module: { active: true, courseId: parse(id, req.params.courseId), course: scope(req) } } }); if (!record) throw missing(); return record; }
async function mutation(db, fn) { try { return await db.$transaction(fn, { isolationLevel: "Serializable" }); } catch (e) { if (["P2002", "P2034"].includes(e.code)) throw new HttpError(409, "CONFLICT", "Record changed. Refresh and retry."); throw e; } }
export function lmsRoutes(db, origin) {
  const router = Router({ mergeParams: true });
  router.use((req,res,next) => { res.set("Cache-Control", "no-store"); if (!["GET","HEAD","OPTIONS"].includes(req.method) && req.get("origin") !== origin) return next(new HttpError(403,"INVALID_ORIGIN","Request origin is not allowed")); next(); });
  router.use(requireAuth(db), requireTenantMembership(db), verified);
  const staff = requireTenantRole("INSTITUTE_ADMIN", "EMPLOYEE", "TEACHER");
  const admin = requireTenantRole("INSTITUTE_ADMIN");
  const permission = code => requirePermission(db, `lms.${code}`);
  const read = (req,res,next) => isStaff(req.tenant) ? permission("view")(req,res,next) : req.tenant.role === "STUDENT" ? next() : next(new HttpError(403,"FORBIDDEN","Learning access denied"));
  router.get("/courses", read, async (req,res) => {
    const {page,search} = parse(query, req.query);
    const where = { ...scope(req), ...(search ? { OR: [{name:{contains:search,mode:"insensitive"}},{code:{contains:search,mode:"insensitive"}}] } : {}) };
    const [items,total] = await db.$transaction([db.academicCourse.findMany({ where, select:courseSelect, orderBy:[{name:"asc"},{id:"asc"}], skip:(page-1)*20,take:20 }),db.academicCourse.count({where})]);
    res.json({canAddCourseContent:await canAddCourseContent(db,req.tenant.instituteId),items:items.map(({mediaKey,...item})=>({...item,hasImage:!!mediaKey})),meta:{page,total,totalPages:Math.max(1,Math.ceil(total/20))}});
  });
  router.get("/courses/:courseId", read, async (req,res) => {
    const c = await course(db,req); const student = !isStaff(req.tenant);
    const modules = await db.curriculumModule.findMany({where:{courseId:c.id,instituteId:req.tenant.instituteId,active:true,course:scope(req),...(student?{materials:{some:{active:true,published:true}}}:{})},orderBy:order,select:{id:true,title:true,description:true,position:true,materials:{where:{active:true,...(student?{published:true}:{})},orderBy:order,select:publicMaterial}}});
    const instructors = student ? [] : await db.courseInstructor.findMany({where:{courseId:c.id,instituteId:req.tenant.instituteId,course:scope(req)},select:{employee:{select:employeeSelect}}});
    let completedMaterialIds=[];
    if(student){const rows=await db.lessonCompletion.findMany({where:{instituteId:req.tenant.instituteId,membershipId:req.tenant.membershipId,material:{active:true,published:true,module:{active:true,courseId:c.id}}},select:{materialId:true}});completedMaterialIds=rows.map(r=>r.materialId);}
    const {mediaKey,...safeCourse}=c;res.json({data:{...safeCourse,canAddCourseContent:await canAddCourseContent(db,req.tenant.instituteId),hasImage:!!mediaKey,modules,instructors,completedMaterialIds}});
  });
  router.put("/courses/:courseId/materials/:materialId/completion",requireTenantRole("STUDENT"),async(req,res)=>{const {completed}=parse(z.object({completed:z.boolean()}).strict(),req.body);await mutation(db,async tx=>{const material=await materialRecord(tx,req,true);const where={instituteId:req.tenant.instituteId,membershipId:req.tenant.membershipId,materialId:material.id};if(completed){await tx.lessonCompletion.upsert({where:{membershipId_materialId_instituteId:where},create:where,update:{}});}else await tx.lessonCompletion.deleteMany({where});});res.json({completed});});
  router.get("/instructors", admin, permission("view"), async(req,res)=>{
    const {page,search}=parse(query,req.query); const where={instituteId:req.tenant.instituteId,active:true,membership:{status:"ACTIVE",user:{status:"ACTIVE",emailVerifiedAt:{not:null}}},AND:[{OR:[{branchId:null},{branch:{active:true}}]}],...(search?{OR:[{employeeCode:{contains:search,mode:"insensitive"}},{membership:{user:{fullName:{contains:search,mode:"insensitive"}}}}]}:{})};
    const [items,total]=await db.$transaction([db.employee.findMany({where,select:employeeSelect,orderBy:{employeeCode:"asc"},skip:(page-1)*20,take:20}),db.employee.count({where})]); res.json({items,meta:{page,total,totalPages:Math.max(1,Math.ceil(total/20))}});
  });
  router.put("/courses/:courseId/instructors/:employeeId", admin, permission("update"), async(req,res)=>{
    const employeeId=parse(id,req.params.employeeId); await mutation(db,async tx=>{await assertNewCourseContent(tx,req.tenant.instituteId);const c=await course(tx,req); const instituteId=req.tenant.instituteId;const e=await tx.employee.findFirst({where:{id:employeeId,instituteId,active:true,OR:[{branchId:null},{branch:{active:true}}],membership:{status:"ACTIVE",user:{status:"ACTIVE",emailVerifiedAt:{not:null}}}}});if(!e)throw missing(); await tx.courseInstructor.upsert({where:{courseId_employeeId:{courseId:c.id,employeeId}},create:{courseId:c.id,employeeId,instituteId},update:{}});await audit(tx,req,"COURSE_INSTRUCTOR_ASSIGNED",c.id,"AcademicCourse");});res.json({message:"Instructor assigned"});
  });
  router.delete("/courses/:courseId/instructors/:employeeId",admin,permission("update"),async(req,res)=>{const employeeId=parse(id,req.params.employeeId);await mutation(db,async tx=>{const c=await course(tx,req);const r=await tx.courseInstructor.deleteMany({where:{courseId:c.id,instituteId:req.tenant.instituteId,employeeId}});if(!r.count)throw missing();await audit(tx,req,"COURSE_INSTRUCTOR_REMOVED",c.id,"AcademicCourse");});res.status(204).end();});
  router.post("/courses/:courseId/modules",staff,permission("create"),async(req,res)=>{const input=parse(moduleSchema,req.body);const data=await mutation(db,async tx=>{await assertNewCourseContent(tx,req.tenant.instituteId);const c=await course(tx,req);const m=await tx.curriculumModule.create({data:{...input,courseId:c.id,instituteId:req.tenant.instituteId}});await audit(tx,req,"CURRICULUM_MODULE_CREATED",m.id,"CurriculumModule");return m;});res.status(201).json({data});});
  router.patch("/courses/:courseId/modules/:moduleId",staff,permission("update"),async(req,res)=>{const input=parse(moduleSchema,req.body);const data=await mutation(db,async tx=>{const m=await moduleRecord(tx,req);const r=await tx.curriculumModule.update({where:{id:m.id,instituteId:req.tenant.instituteId},data:input});await audit(tx,req,"CURRICULUM_MODULE_UPDATED",m.id,"CurriculumModule");return r;});res.json({data});});
  router.delete("/courses/:courseId/modules/:moduleId",staff,permission("update"),async(req,res)=>{await mutation(db,async tx=>{const m=await moduleRecord(tx,req);if(await tx.learningMaterial.count({where:{moduleId:m.id,instituteId:req.tenant.instituteId,active:true}}))throw new HttpError(409,"ACTIVE_MATERIALS","Archive the module materials first");await tx.curriculumModule.update({where:{id:m.id,instituteId:req.tenant.instituteId},data:{active:false}});await audit(tx,req,"CURRICULUM_MODULE_ARCHIVED",m.id,"CurriculumModule");});res.status(204).end();});
  router.post("/courses/:courseId/modules/:moduleId/materials",staff,permission("create"),async(req,res)=>{const input=parse(materialSchema,req.body);const data=await mutation(db,async tx=>{await assertNewCourseContent(tx,req.tenant.instituteId);const m=await moduleRecord(tx,req);const r=await tx.learningMaterial.create({data:{...input,instituteId:req.tenant.instituteId,moduleId:m.id},select:publicMaterial});await audit(tx,req,"LEARNING_MATERIAL_CREATED",r.id);return r;});res.status(201).json({data});});
  router.patch("/courses/:courseId/materials/:materialId",staff,permission("update"),async(req,res)=>{const input=parse(editSchema,req.body);const data=await mutation(db,async tx=>{const m=await materialRecord(tx,req);if(m.published)throw new HttpError(409,"PUBLISHED","Unpublish before editing");if(input.type!==m.type)throw new HttpError(400,"TYPE_IMMUTABLE","Create a new material to change its type");const r=await tx.learningMaterial.update({where:{id:m.id,instituteId:req.tenant.instituteId},data:input,select:publicMaterial});await audit(tx,req,"LEARNING_MATERIAL_UPDATED",m.id);return r;});res.json({data});});
  router.post("/courses/:courseId/materials/:materialId/publish",staff,permission("publish"),async(req,res)=>{const {published}=parse(z.object({published:z.boolean()}).strict(),req.body);await mutation(db,async tx=>{const m=await materialRecord(tx,req);if(published&&!materialReady(m))throw new HttpError(400,"CONTENT_REQUIRED","Add learning content before publishing");await tx.learningMaterial.update({where:{id:m.id,instituteId:req.tenant.instituteId},data:{published}});await audit(tx,req,published?"LEARNING_MATERIAL_PUBLISHED":"LEARNING_MATERIAL_UNPUBLISHED",m.id);});res.json({message:published?"Published":"Unpublished"});});
  router.delete("/courses/:courseId/materials/:materialId",staff,permission("update"),async(req,res)=>{await mutation(db,async tx=>{const m=await materialRecord(tx,req);if(m.published)throw new HttpError(409,"PUBLISHED","Unpublish before archiving");await tx.learningMaterial.update({where:{id:m.id,instituteId:req.tenant.instituteId},data:{active:false}});await audit(tx,req,"LEARNING_MATERIAL_ARCHIVED",m.id);});res.status(204).end();});
  router.put("/courses/:courseId/materials/:materialId/file",staff,permission("update"),async(req,res,next)=>{const m=await materialRecord(db,req);if(m.published||m.fileKey||!["PDF","VIDEO"].includes(m.type))throw new HttpError(409,"FILE_NOT_ALLOWED","Upload is available only for an empty draft file material");next();},raw({type:"application/octet-stream",limit:"25mb"}),async(req,res)=>{
    const m=await materialRecord(db,req);if(!validFile(m.type,req.body))throw new HttpError(400,"INVALID_FILE","Choose a valid PDF or MP4 file (up to 25 MB)");
    let fileKey;
    if(useCloudLearning()) fileKey=await cloudStorage.upload({instituteId:req.tenant.instituteId,kind:"learning",recordId:m.id,format:m.type==="PDF"?"pdf":"mp4",bytes:req.body});
    else {fileKey=randomUUID();await mkdir(storage(),{recursive:true,mode:0o700});await writeFile(path.join(storage(),fileKey),req.body,{flag:"wx",mode:0o600});}
    // Keep a possible orphan on transaction failure: deleting after an ambiguous commit could lose a referenced file.
    await mutation(db,async tx=>{const current=await materialRecord(tx,req);if(current.published||current.fileKey)throw new HttpError(409,"FILE_EXISTS","File already assigned");await tx.learningMaterial.update({where:{id:current.id,instituteId:req.tenant.instituteId},data:{fileKey,fileSize:req.body.length}});await audit(tx,req,"LEARNING_FILE_UPLOADED",current.id);});res.json({message:"File uploaded"});
  });
  router.get("/courses/:courseId/materials/:materialId/file",read,async(req,res,next)=>{const m=await materialRecord(db,req,!isStaff(req.tenant));if(!m.fileKey)throw missing();if(m.fileKey.startsWith("cloud:")){const result=await cloudStorage.download({instituteId:req.tenant.instituteId,kind:"learning",recordId:m.id,key:m.fileKey});if(result.format!==(m.type==="PDF"?"pdf":"mp4"))throw missing();res.set("Content-Type",m.type==="PDF"?"application/pdf":"video/mp4");res.set("Content-Disposition",`attachment; filename="learning-material.${result.format}"`);return res.send(result.bytes);}if(!id.safeParse(m.fileKey).success)throw missing();const file=path.join(storage(),m.fileKey);try{await stat(file);}catch(e){if(e.code==="ENOENT")throw missing();throw e;}res.set("Content-Type",m.type==="PDF"?"application/pdf":"video/mp4");res.set("Content-Disposition",`attachment; filename="learning-material.${m.type==="PDF"?"pdf":"mp4"}"`);res.sendFile(file,err=>{if(err)next(err);});});
  return router;
}

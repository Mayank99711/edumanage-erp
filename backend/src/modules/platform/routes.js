import {Router} from 'express';
import {z} from 'zod';
import {HttpError} from '../../shared/errors.js';
import {requireAuth,requirePlatformRole} from '../access/authorization.js';
import {hashPassword,normalizeEmail} from '../access/crypto.js';
const text=z.string().trim().min(1).max(200);
const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
const id=z.string().uuid();
const type=z.object({name:text,slug,active:z.boolean()}).strict();
const category=type.extend({typeId:id,parentId:id.nullable(),description:z.string().max(2000),displayOrder:z.number().int().min(0)}).strict();
const institute=z.object({name:text,slug,typeId:id,categoryId:id.nullable(),location:text,description:z.string().min(1).max(5000)}).strict();
function parse(schema,body){const r=schema.safeParse(body);if(!r.success)throw new HttpError(400,'VALIDATION_ERROR','Invalid input');return r.data;}
function fail(message){throw new HttpError(400,'INVALID_REFERENCE',message);}
export function platformRoutes(db,origin){
 const r=Router();r.use(requireAuth(db),requirePlatformRole('SUPER_ADMIN'));
 r.use((req,res,next)=>{res.set('Cache-Control','no-store');if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('origin')!==origin)return next(new HttpError(403,'INVALID_ORIGIN','Request origin is not allowed'));next();});
 const audit=(tx,req,action,entityType,entityId)=>tx.auditLog.create({data:{actorId:req.user.id,action,entityType,entityId,requestId:req.id}});
 const write=(action,entity,fn)=>async(req,res)=>{try{const result=await db.$transaction(async tx=>{const row=await fn(tx,req);await audit(tx,req,action,entity,row.id);return row;});res.status(201).json(result);}catch(e){if(e.code==='P2002')throw new HttpError(409,'DUPLICATE','Record already exists');if(e.code==='P2025')throw new HttpError(404,'NOT_FOUND','Record not found');throw e;}};
 r.get('/overview',async(req,res)=>{const [institutions,users,activeUsers,published]=await Promise.all([db.institute.count(),db.user.count(),db.user.count({where:{status:'ACTIVE'}}),db.institute.count({where:{published:true,approved:true}})]);res.json({institutions,users,activeUsers,published});});
 r.get('/types',async(req,res)=>res.json(await db.instituteType.findMany({orderBy:{name:'asc'},take:200})));
 r.post('/types',write('TYPE_CREATED','InstituteType',(tx,req)=>tx.instituteType.create({data:parse(type,req.body)})));
 r.patch('/types/:id',write('TYPE_UPDATED','InstituteType',(tx,req)=>tx.instituteType.update({where:{id:parse(id,req.params.id)},data:parse(type,req.body)})));
 r.get('/categories',async(req,res)=>res.json(await db.discoveryCategory.findMany({orderBy:{name:'asc'},take:200})));
 async function checkCategory(tx,d,current){if(!await tx.instituteType.findUnique({where:{id:d.typeId}}))fail('Unknown institution type');if(d.parentId){const seen=new Set(current?[current]:[]);let p=d.parentId;while(p){if(seen.has(p))fail('Category cycle');seen.add(p);const row=await tx.discoveryCategory.findUnique({where:{id:p}});if(!row||row.typeId!==d.typeId)fail('Invalid parent category');p=row.parentId;}}}
 r.post('/categories',write('CATEGORY_CREATED','DiscoveryCategory',async(tx,req)=>{const d=parse(category,req.body);await checkCategory(tx,d);return tx.discoveryCategory.create({data:d});}));
 r.patch('/categories/:id',write('CATEGORY_UPDATED','DiscoveryCategory',async(tx,req)=>{const key=parse(id,req.params.id),d=parse(category,req.body);const old=await tx.discoveryCategory.findUnique({where:{id:key}});if(!old)throw new HttpError(404,'NOT_FOUND','Category not found');if(old.typeId!==d.typeId||old.parentId!==d.parentId)fail('Category hierarchy cannot be changed after creation');await checkCategory(tx,d,key);return tx.discoveryCategory.update({where:{id:key},data:d});}));
 r.get('/institutions',async(req,res)=>res.json(await db.institute.findMany({orderBy:{createdAt:'desc'},take:200})));
 r.post('/institutions',write('INSTITUTE_CREATED','Institute',async(tx,req)=>{const d=parse(institute,req.body);const t=await tx.instituteType.findUnique({where:{id:d.typeId}});if(!t?.active)fail('Select an active type');if(d.categoryId){const c=await tx.discoveryCategory.findUnique({where:{id:d.categoryId}});if(!c?.active||c.typeId!==d.typeId)fail('Invalid category');}return tx.institute.create({data:{...d,approved:true,published:false}});}));
 r.patch('/institutions/:id/publish',write('INSTITUTE_PUBLICATION_CHANGED','Institute',async(tx,req)=>{const {published}=parse(z.object({published:z.boolean()}).strict(),req.body);const key=parse(id,req.params.id);return tx.institute.update({where:{id:key},data:{published}});}));
 r.get('/admins',async(req,res)=>res.json(await db.tenantMembership.findMany({where:{role:'INSTITUTE_ADMIN'},select:{id:true,instituteId:true,status:true,user:{select:{email:true,fullName:true,status:true}}},take:200})));
 r.post('/admins',write('INSTITUTE_ADMIN_CREATED','User',async(tx,req)=>{const d=parse(z.object({fullName:text,email:z.string().email().max(254),password:z.string().min(12).max(128),instituteId:id}).strict(),req.body);if(!await tx.institute.findUnique({where:{id:d.instituteId}}))fail('Unknown institution');const user=await tx.user.create({data:{fullName:d.fullName,email:normalizeEmail(d.email),passwordHash:await hashPassword(d.password),status:'ACTIVE',platformRole:'USER'},select:{id:true,email:true,fullName:true}});await tx.tenantMembership.create({data:{userId:user.id,instituteId:d.instituteId,status:'ACTIVE',role:'INSTITUTE_ADMIN'}});return user;}));
 r.patch('/admins/:id',async(req,res)=>{
   const membershipId=parse(id,req.params.id);

   const input=parse(z.object({
     fullName:text,
     status:z.enum(['ACTIVE','SUSPENDED'])
   }).strict(),req.body);

   try {
     const result=await db.$transaction(async tx=>{
       const membership=await tx.tenantMembership.findFirst({
         where:{
           id:membershipId,
           role:'INSTITUTE_ADMIN',
           user:{platformRole:'USER'}
         },
         include:{user:true}
       });

       if(!membership){
         throw new HttpError(
           404,'NOT_FOUND','Institute administrator not found'
         );
       }

       if(!['ACTIVE','SUSPENDED'].includes(membership.status)){
         throw new HttpError(
           409,'INVALID_STATUS','Membership cannot be updated'
         );
       }

       if(membership.userId===req.user.id){
         throw new HttpError(
           403,'SELF_UPDATE_DENIED','Cannot modify your own access'
         );
       }

       if(input.status==='ACTIVE' && membership.user.status!=='ACTIVE'){
         throw new HttpError(
           409,'ACCOUNT_INACTIVE','User account is not active'
         );
       }

       await tx.user.update({
         where:{id:membership.userId},
         data:{fullName:input.fullName}
       });

       const updated=await tx.tenantMembership.update({
         where:{id:membershipId},
         data:{status:input.status},
         select:{
           id:true,
           instituteId:true,
           status:true,
           user:{
             select:{
               fullName:true,
               email:true,
               status:true
             }
           }
         }
       });

       await tx.auditLog.create({
         data:{
           actorId:req.user.id,
           instituteId:membership.instituteId,
           action:'INSTITUTE_ADMIN_UPDATED',
           entityType:'TenantMembership',
           entityId:membershipId,
           requestId:req.id,
           metadata:{
             previousName:membership.user.fullName,
             newName:input.fullName,
             previousStatus:membership.status,
             newStatus:input.status
           }
         }
       });

       return updated;
     },{isolationLevel:'Serializable'});

     res.json(result);

   } catch(error){
     if(error.code==='P2034'){
       throw new HttpError(
         409,'UPDATE_CONFLICT','Concurrent update detected. Retry.'
       );
     }
     throw error;
   }
 });
 r.get('/audit',async(req,res)=>res.json(await db.auditLog.findMany({orderBy:{createdAt:'desc'},take:100,select:{id:true,action:true,entityType:true,createdAt:true}})));
 return r;
}

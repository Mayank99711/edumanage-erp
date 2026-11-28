import {retireOtherCovers,publishedGalleryScope} from './website-cover-publication.js';
import {registerWebsiteImageRoutes} from './website-image-routes.js';
import { z } from 'zod';
import { HttpError } from '../../shared/errors.js';
import { requirePermission } from '../access/permissions.js';
import { websitePages, websiteContentError, sectionScope } from './website-policy.js';
const select={id:true,title:true,content:true,published:true,displayOrder:true};
const input=z.object({page:z.enum(websitePages),heading:z.string().trim().min(1).max(100),content:z.string().trim().min(1).max(5000),displayOrder:z.number().int().min(0).max(999)}).strict();
const key=z.string().uuid();
function parse(schema,value){const result=schema.safeParse(value);if(!result.success)throw new HttpError(400,'VALIDATION_ERROR','Check the website content fields.');return result.data;}
function content(body){const v=parse(input,body);const error=websiteContentError(v.page,v.content);if(error)throw new HttpError(400,'VALIDATION_ERROR',error);return {title:`${v.page}: ${v.heading}`,content:v.content,displayOrder:v.displayOrder};}
async function audit(tx,req,action,id){await tx.auditLog.create({data:{actorId:req.user.id,instituteId:req.tenant.instituteId,action,entityType:'PublicSection',entityId:id,requestId:req.id}});}
const missing=()=>new HttpError(404,'NOT_FOUND','Website content not found in this institution.');
const conflict=()=>new HttpError(409,'PUBLISHED','Unpublish this content before editing or deleting it.');
export function registerWebsiteRoutes(router,db){
  registerWebsiteImageRoutes(router,db);
  router.get('/website',requirePermission(db,'website.view'),async(req,res)=>{
    const instituteId=req.tenant.instituteId;
    const [institute,sections]=await Promise.all([db.institute.findUnique({where:{id:instituteId},select:{slug:true,name:true,approved:true,published:true}}),db.publicSection.findMany({where:{instituteId},select,orderBy:[{displayOrder:'asc'},{id:'asc'}],take:200})]);
    if(!institute)throw missing();res.json({data:{institute,sections}});
  });
  router.post('/website',requirePermission(db,'website.update'),async(req,res)=>{
    const data=content(req.body),instituteId=req.tenant.instituteId;
    const section=await db.$transaction(async tx=>{if(await tx.publicSection.count({where:{instituteId}})>=200)throw new HttpError(409,'LIMIT','Website content limit reached.');const row=await tx.publicSection.create({data:{...data,instituteId,published:false},select});await audit(tx,req,'WEBSITE_SECTION_CREATED',row.id);return row;},{isolationLevel:'Serializable'});
    res.status(201).json({data:section});
  });
  router.patch('/website/:id',requirePermission(db,'website.update'),async(req,res)=>{
    const data=content(req.body),where=sectionScope(req.tenant.instituteId,parse(key,req.params.id));
    const section=await db.$transaction(async tx=>{const row=await tx.publicSection.findFirst({where,select});if(!row)throw missing();if(row.published)throw conflict();const changed=await tx.publicSection.updateMany({where:{...where,published:false},data});if(changed.count!==1)throw conflict();await audit(tx,req,'WEBSITE_SECTION_UPDATED',row.id);return tx.publicSection.findFirst({where,select});});res.json({data:section});
  });
  // Edit a live gallery atomically, without withdrawing its existing photographs first.
  router.patch('/website/:id/published-photos',requirePermission(db,'website.update'),requirePermission(db,'website.publish'),async(req,res)=>{
    const {expectedContent,expectedTitle,expectedDisplayOrder,...body}=parse(input.extend({expectedContent:z.string().max(5000),expectedTitle:z.string().max(120),expectedDisplayOrder:z.number().int().min(0).max(999)}).strict(),req.body);
    if(body.page!=='Gallery')throw new HttpError(400,'VALIDATION_ERROR','Only published galleries may be edited here.');
    const data=content(body),where=sectionScope(req.tenant.instituteId,parse(key,req.params.id));
    const section=await db.$transaction(async tx=>{const row=await tx.publicSection.findFirst({where,select});if(!row)throw missing();if(!row.published||!row.title.startsWith('Gallery:')||row.content!==expectedContent||row.title!==expectedTitle||row.displayOrder!==expectedDisplayOrder)throw new HttpError(409,'CONFLICT','Gallery changed. Reload and try again.');const changed=await tx.publicSection.updateMany({where:publishedGalleryScope(req.tenant.instituteId,row.id,{title:expectedTitle,content:expectedContent,displayOrder:expectedDisplayOrder}),data});if(changed.count!==1)throw new HttpError(409,'CONFLICT','Gallery changed. Reload and try again.');await audit(tx,req,'WEBSITE_GALLERY_UPDATED',row.id);return tx.publicSection.findFirst({where,select});});res.json({data:section});
  });
  router.post('/website/:id/publication',requirePermission(db,'website.publish'),async(req,res)=>{
    const {published}=parse(z.object({published:z.boolean()}).strict(),req.body),where=sectionScope(req.tenant.instituteId,parse(key,req.params.id));
    const section=await db.$transaction(async tx=>{const row=await tx.publicSection.findFirst({where,select});if(!row)throw missing();if(published){const page=row.title.split(':')[0];const error=websiteContentError(page,row.content);if(error)throw new HttpError(400,'VALIDATION_ERROR','Edit this content to assign a valid page before publishing. '+error);}if(published&&row.title.startsWith('Home:'))await retireOtherCovers(tx,req.tenant.instituteId,row.id,id=>audit(tx,req,'WEBSITE_COVER_SUPERSEDED',id));if(row.published!==published){const changed=await tx.publicSection.updateMany({where:{...where,published:row.published,title:row.title,content:row.content},data:{published}});if(changed.count!==1)throw new HttpError(409,'CONFLICT','Content changed. Refresh and retry.');await audit(tx,req,published?'WEBSITE_SECTION_PUBLISHED':'WEBSITE_SECTION_UNPUBLISHED',row.id);}return tx.publicSection.findFirst({where,select});},{isolationLevel:'Serializable'});res.json({data:section});
  });
  router.delete('/website/:id',requirePermission(db,'website.update'),async(req,res)=>{
    const where=sectionScope(req.tenant.instituteId,parse(key,req.params.id));await db.$transaction(async tx=>{const row=await tx.publicSection.findFirst({where,select});if(!row)throw missing();if(row.published)throw conflict();const changed=await tx.publicSection.deleteMany({where:{...where,published:false}});if(changed.count!==1)throw conflict();await audit(tx,req,'WEBSITE_SECTION_DELETED',row.id);});res.status(204).end();
  });
}

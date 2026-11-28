import {publicDocumentsEnabled,parsePublicMultipart,scanAdmissionDocument} from "./public-document-policy.js";
import {cloudStorage} from "../../shared/storage/admission-cloudinary.js";
import {registerAdmissionDocumentRoutes} from "./documents.js";
import {guardianContact} from './guardian-contact.js';
import {correctApplication} from "./correction.js";
import {validateSelection,admissionOptions} from './intake.js';
import { createManualApplication } from "./manual.js";
import { approveApplication } from "./approval.js";
import { Router } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import rateLimit from "express-rate-limit";
import { HttpError } from "../../shared/errors.js";
import {
  requireAuth,
  requireTenantMembership,
  requireTenantRole
} from "../access/authorization.js";
import { requirePermission } from "../access/permissions.js";

const wrap = fn => (req, res, next) =>
  Promise.resolve().then(() => fn(req, res)).catch(next);

const id = z.string().uuid();

const statuses = [
  "DRAFT",
  "PENDING",
  "UNDER_REVIEW",
  "ADDITIONAL_INFORMATION_REQUIRED",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN"
];

const guardianFields={guardianName:z.string().max(120).nullable().optional(),guardianRelationship:z.string().max(60).nullable().optional(),guardianPhone:z.string().max(25).nullable().optional(),guardianEmail:z.string().max(254).nullable().optional()};
const applicationSchema = z.object({
  ...guardianFields,
  applicantName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254)
    .transform(v => v.toLowerCase()),
  phone: z.string().trim().min(7).max(25)
    .regex(/^[0-9+()\s-]+$/),
  dateOfBirth: z.string().datetime()
    .transform(v => new Date(v))
    .refine(v => v < new Date(), "Invalid date of birth"),
  address: z.string().trim().min(5).max(1000),
  previousSchool: z.string().trim().max(200)
    .nullable().optional(),
  sessionId: id,
  classId: id.nullable().optional(),
  courseId: id.nullable().optional(),
  collegeSemesterId: id.nullable().optional()
}).strict().refine(
  v => [v.classId,v.courseId,v.collegeSemesterId].filter(Boolean).length === 1,
  "Select exactly one class, course or college semester"
);

const reviewSchema = z.object({
  status: z.enum([
    "UNDER_REVIEW",
    "ADDITIONAL_INFORMATION_REQUIRED",
    "REJECTED"
  ]),
  remarks: z.string().trim().min(3).max(2000)
}).strict();

const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(statuses).optional()
}).strict();

function parse(schema, value) {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      result.error.issues.map(issue =>
        `${issue.path.join(".")}: ${issue.message}`
      ).join("; ")
    );
  }

  return result.data;
}

function protectOrigin(origin) {
  return (req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)
        && req.get("origin") !== origin) {
      return next(new HttpError(
        403, "INVALID_ORIGIN", "Request origin is not allowed"
      ));
    }

    next();
  };
}

async function publicInstitute(db, slug) {
  const institute = await db.institute.findFirst({
    where: {
      slug,
      approved: true,
      published: true,
      type:{active:true},
      OR:[{categoryId:null},{category:{active:true,OR:[{parentId:null},{parent:{active:true,parentId:null}}]}}]
    },
    select: { id: true, name: true, slug: true }
  });

  if (!institute) {
    throw new HttpError(
      404, "NOT_FOUND", "Institution unavailable"
    );
  }

  return institute;
}

export function publicAdmissionRoutes(db, origin) {
  const router = Router();

  router.use(protectOrigin(origin));

  router.get("/:slug/options", wrap(async (req, res) => {
    const institute = await publicInstitute(db, req.params.slug);

    res.json({data:{...await admissionOptions(db,institute),documentUploadEnabled:publicDocumentsEnabled()}});
  }));

  const submissionLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMITED",
        message: "Too many submissions. Try again later."
      }
    }
  });

  router.post("/:slug/applications",
    submissionLimiter,
    parsePublicMultipart,
    wrap(async (req, res) => {
      const institute = await publicInstitute(db, req.params.slug);
      const input = parse(applicationSchema, req.body);
      const contact=guardianContact(input);
      const documents=req.publicDocuments||[];
      await validateSelection(db,institute.id,input);
      // Screen before any cloud or database write. Never attach files to a pre-existing application.
      for(const document of documents)await scanAdmissionDocument(document.bytes);
      const applicationId=randomUUID();
      const staged=[];
      if(documents.length){
        const existing=await db.admissionApplication.findFirst({where:{instituteId:institute.id,email:input.email,sessionId:input.sessionId,classId:input.classId||null,courseId:input.courseId||null,collegeSemesterId:input.collegeSemesterId||null,status:{in:['PENDING','UNDER_REVIEW','ADDITIONAL_INFORMATION_REQUIRED','APPROVED']}},select:{id:true}});
        if(existing)return res.status(202).json({message:'Your admission request has been received for processing.'});
        {for(const document of documents){const id=randomUUID();const storageKey=await cloudStorage.upload({instituteId:institute.id,recordId:id,kind:'admission-document',format:document.format,bytes:document.bytes});staged.push({id,category:document.category,format:document.format,storageKey});}}
      }
      await db.$transaction(async tx => {
        await validateSelection(tx, institute.id, input);

        const existing = await tx.admissionApplication.findFirst({
          where: {
            instituteId: institute.id,
            email: input.email,
            sessionId: input.sessionId,
            classId: input.classId || null,
            courseId: input.courseId || null,
            collegeSemesterId: input.collegeSemesterId || null,
            status: {
              in: [
                "PENDING",
                "UNDER_REVIEW",
                "ADDITIONAL_INFORMATION_REQUIRED",
                "APPROVED"
              ]
            }
          },
          select: { id: true }
        });

        // Generic response avoids exposing existing applicants.
        if (existing) return;

        const application = await tx.admissionApplication.create({
          data: {
            ...input,
            ...contact,
            id:applicationId,
            instituteId: institute.id,
            applicationNo: `ADM-${randomUUID().toUpperCase()}`,
            status: "PENDING"
          }
        });

        // The database stores private storage keys only. A public caller cannot list or retrieve attachments.
        if(staged.length){await tx.admissionDocument.createMany({data:staged.map(d=>({...d,instituteId:institute.id,applicationId:application.id,uploadedBy:'PUBLIC_APPLICANT'}))});}
        await tx.admissionStatusHistory.create({
          data: {
            applicationId: application.id,
            instituteId: institute.id,
            newStatus: "PENDING"
          }
        });

        await tx.auditLog.create({
          data: {
            instituteId: institute.id,
            action: "ADMISSION_SUBMITTED",
            entityType: "AdmissionApplication",
            entityId: application.id,
            requestId: req.id,
            metadata:{documentCount:staged.length}
          }
        });
      }, { isolationLevel: "Serializable" });

      res.status(202).json({
        message: "Your admission request has been received for processing."
      });
    })
  );

  router.use(admissionErrorHandler);

  return router;
}

export function admissionRoutes(db, origin) {
  const router = Router({ mergeParams: true });

  router.use(protectOrigin(origin));
  router.use(requireAuth(db));
  router.use(requireTenantMembership(db));
  router.use(requireTenantRole("INSTITUTE_ADMIN"));
  registerAdmissionDocumentRoutes(router,db);

  router.get("/options", requirePermission(db,"admissions.create"),wrap(async(req,res)=>{
    const institute=await db.institute.findUnique({where:{id:req.tenant.instituteId},select:{id:true,name:true,slug:true}});
    if(!institute)throw new HttpError(404,"NOT_FOUND","Institution unavailable");
    res.json({data:await admissionOptions(db,institute)});
  }));

  // Staff-entered applications follow exactly the same approval workflow as online applications.
  router.post("/applications",
    requirePermission(db, "admissions.create"),
    wrap(async (req, res) => {
      const input = parse(applicationSchema, req.body);
      const instituteId = req.tenant.instituteId;
      const data = await db.$transaction(async tx => {
        await validateSelection(tx, instituteId, input);
        return createManualApplication(tx, { instituteId, actorId: req.user.id,
          requestId: req.id, input });
      }, { isolationLevel: "Serializable" });
      res.status(201).json({ data, message: "Application created. Review and approve it to enroll the student." });
    })
  );

  router.get("/applications",
    requirePermission(db, "admissions.view"),
    wrap(async (req, res) => {
      const query = parse(listSchema, req.query);
      const instituteId = req.tenant.instituteId;

      const where = {
        instituteId,
        ...(query.status ? { status: query.status } : {}),
        ...(query.search ? {
          OR: [
            {
              applicantName: {
                contains: query.search,
                mode: "insensitive"
              }
            },
            {
              email: {
                contains: query.search,
                mode: "insensitive"
              }
            },
            {
              applicationNo: {
                contains: query.search,
                mode: "insensitive"
              }
            }
          ]
        } : {})
      };

      const [items, total] = await db.$transaction([
        db.admissionApplication.findMany({
          where,
          include: {
            session: true,
            academicClass: true,
            course: true,
            collegeSemester: {include:{degree:true}}
          },
          orderBy: [
            { createdAt: "desc" },
            { id: "desc" }
          ],
          skip: (query.page - 1) * query.limit,
          take: query.limit
        }),
        db.admissionApplication.count({ where })
      ]);

      res.json({
        items,
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit)
        }
      });
    })
  );

  router.get("/applications/:id",
    requirePermission(db, "admissions.view"),
    wrap(async (req, res) => {
      const applicationId = parse(id, req.params.id);

      const data = await db.admissionApplication.findFirst({
        where: {
          id: applicationId,
          instituteId: req.tenant.instituteId
        },
        include: {
          session: true,
          academicClass: true,
          course: true,
          collegeSemester: {include:{degree:true}},
          history: {
            orderBy: { createdAt: "asc" }
          },
          enrollment: true
        }
      });

      if (!data) {
        throw new HttpError(
          404, "NOT_FOUND", "Application not found"
        );
      }

      res.json({ data });
    })
  );

  router.patch("/applications/:id/details", requirePermission(db,"admissions.update"),wrap(async(req,res)=>{
    const input=parse(z.object({...guardianFields,applicantName:z.string().trim().min(2).max(120),phone:z.string().trim().min(7).max(25).regex(/^[0-9+()\s-]+$/),dateOfBirth:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),address:z.string().trim().min(5).max(1000),previousSchool:z.string().trim().max(200).nullable(),version:z.string().datetime(),remarks:z.string().trim().min(3).max(1000)}).strict(),req.body);
    const data=await db.$transaction(tx=>correctApplication(tx,req.tenant,req.user,parse(id,req.params.id),input,req.id),{isolationLevel:"Serializable"});
    res.json({data});
  }));

  router.patch("/applications/:id/review",
    (req, res, next) => {
      if (req.body?.status === "REJECTED") {
        return requirePermission(db, "admissions.reject")(req, res, next);
      }
      next();
    },
    requirePermission(db, "admissions.update"),
    wrap(async (req, res) => {
      const applicationId = parse(id, req.params.id);
      const input = parse(reviewSchema, req.body);
      const instituteId = req.tenant.instituteId;

      const allowed = {
        PENDING: ["UNDER_REVIEW"],
        UNDER_REVIEW: [
          "ADDITIONAL_INFORMATION_REQUIRED",
          "REJECTED"
        ],
        ADDITIONAL_INFORMATION_REQUIRED: [
          "UNDER_REVIEW",
          "REJECTED"
        ]
      };

      const data = await db.$transaction(async tx => {
        const current = await tx.admissionApplication.findFirst({
          where: {
            id: applicationId,
            instituteId
          }
        });

        if (!current) {
          throw new HttpError(
            404, "NOT_FOUND", "Application not found"
          );
        }

        if (!(allowed[current.status] || []).includes(input.status)) {
          throw new HttpError(
            409, "INVALID_TRANSITION",
            "Application status transition is not allowed"
          );
        }

        const updated = await tx.admissionApplication.updateMany({
          where: {
            id: applicationId,
            instituteId,
            status: current.status
          },
          data: {
            status: input.status,
            reviewRemarks: input.remarks,
            reviewedBy: req.user.id,
            reviewedAt: new Date()
          }
        });

        if (updated.count !== 1) {
          throw new HttpError(
            409, "CONCURRENT_UPDATE",
            "Application changed. Refresh and try again."
          );
        }

        await tx.admissionStatusHistory.create({
          data: {
            applicationId,
            instituteId,
            previousStatus: current.status,
            newStatus: input.status,
            remarks: input.remarks,
            changedBy: req.user.id
          }
        });

        await tx.auditLog.create({
          data: {
            actorId: req.user.id,
            instituteId,
            action: "ADMISSION_REVIEWED",
            entityType: "AdmissionApplication",
            entityId: applicationId,
            requestId: req.id
          }
        });

        return tx.admissionApplication.findFirst({
          where: {
            id: applicationId,
            instituteId
          }
        });
      });

      res.json({ data });
    })
  );

  router.post(
    "/applications/:id/approve",
    requirePermission(db, "admissions.approve"),
    approveApplication(db)
  );

  router.use(admissionErrorHandler);

  return router;
}

function admissionErrorHandler(error, req, res, next) {
  if (["P2002", "P2034"].includes(error.code)) {
    return next(new HttpError(
      409, "REQUEST_CONFLICT",
      "Request conflicts with another operation. Try again."
    ));
  }

  next(error);
}

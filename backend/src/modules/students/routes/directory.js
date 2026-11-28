import { correctStudentContact } from "../profile-correction.js";
import { publishedSummary } from "../../assessments/summary.js";
import { z } from "zod";
import { HttpError } from "../../../shared/errors.js";
import { requirePermission } from "../../access/permissions.js";
import { id, listSchema, parse } from "../validation.js";
import { wrap, studentInclude, guardianInclude, enrollment } from "../route-helpers.js";

export function registerStudentDirectory(router, db) {
  // Student directory
  router.get("/",
    requirePermission(db, "students.view"),
    wrap(async (req, res) => {
      const query = parse(listSchema, req.query);
      const instituteId = req.tenant.instituteId;

      const where = {
        instituteId,
        ...(query.status ? { status: query.status } : {}),
        ...(query.sessionId ? { sessionId: query.sessionId } : {}),
        ...(query.classId ? { classId: query.classId } : {}),
        ...(query.courseId ? { courseId: query.courseId } : {}),
        ...(query.search ? {
          OR: [
            {
              studentCode: {
                contains: query.search,
                mode: "insensitive"
              }
            },
            {
              student: {
                fullName: {
                  contains: query.search,
                  mode: "insensitive"
                }
              }
            },
            {
              student: {
                user: {
                  email: {
                    contains: query.search,
                    mode: "insensitive"
                  }
                }
              }
            }
          ]
        } : {})
      };

      const [items, total] = await db.$transaction([
        db.studentEnrollment.findMany({
          where,
          include: studentInclude,
          orderBy: [
            { enrolledAt: "desc" },
            { id: "desc" }
          ],
          skip: (query.page - 1) * query.limit,
          take: query.limit
        }),
        db.studentEnrollment.count({ where })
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

  // Student details
  router.get("/:id",
    requirePermission(db, "students.view"),
    wrap(async (req, res) => {
      const enrollmentId = parse(id, req.params.id);

      const data = await db.studentEnrollment.findFirst({
        where: {
          id: enrollmentId,
          instituteId: req.tenant.instituteId
        },
        include: {
          ...studentInclude,
          guardians: {
            where: { active: true },
            include: guardianInclude
          }
        }
      });

      if (!data) {
        throw new HttpError(
          404, "NOT_FOUND", "Student not found"
        );
      }

      res.json({ data });
    })
  );

  router.get("/:id/academic-summary",requirePermission(db,"students.view"),requirePermission(db,"examinations.view"),wrap(async(req,res)=>{
    res.json({data:await publishedSummary(db,{instituteId:req.tenant.instituteId},parse(id,req.params.id))});
  }));

  router.patch("/:id/contact",requirePermission(db,"students.update"),wrap(async(req,res)=>{
    const input=parse(z.object({phone:z.string().trim().min(7).max(25).regex(/^[0-9+()\s-]+$/),address:z.string().trim().min(5).max(1000),version:z.string().datetime()}).strict(),req.body);
    await db.$transaction(tx=>correctStudentContact(tx,req.tenant,req.user,parse(id,req.params.id),input,req.id),{isolationLevel:"Serializable"});
    res.json({message:"Student contact details updated"});
  }));

  // Change enrollment status
}

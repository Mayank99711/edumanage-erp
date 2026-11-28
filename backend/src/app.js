import { mountWebFrontend } from "./hosting/web-frontend.js";
import {notificationRoutes} from "./modules/notifications/routes.js";
import {hierarchyRoutes,publicHierarchyRoutes} from "./modules/hierarchy/routes.js";
import { privateApiProtection } from "./shared/private-api-protection.js";
import {digitalLibraryRoutes} from './modules/operations/digital-routes.js';
import {completionRoutes} from "./modules/assessments/completion-routes.js";
import {subscriptionRoutes} from "./modules/platform/subscription-routes.js";
import {operationsRoutes} from "./modules/operations/routes.js";
import {recoveryRoutes} from "./modules/access/password-recovery-routes.js";
import {assessmentRoutes} from "./modules/assessments/routes.js";
import {razorpayRoutes,razorpayWebhook} from "./modules/fees/razorpay-routes.js";
import {feeRoutes} from "./modules/fees/routes.js";
import { timetableRoutes } from "./modules/timetable/routes.js";
import { attendanceRoutes } from "./modules/attendance/routes.js";
import { mediaRoutes } from "./modules/media/routes.js";
import { lmsRoutes } from "./modules/lms/routes.js";
import { employeeWorkspaceRoutes } from "./modules/employee-workspace/routes.js";
import { employeeAccessRoutes } from "./modules/institute-admin/employee-access-routes.js";
import { invitationRoutes } from "./modules/access/invitation-routes.js";
import { studentPortalRoutes } from "./modules/student-portal/routes.js";
import { studentRoutes } from "./modules/students/routes.js";
import { activationRoutes } from "./modules/access/activation-routes.js";
import { admissionRoutes, publicAdmissionRoutes } from "./modules/admissions/routes.js";
import { academicRoutes } from './modules/academics/routes.js';
import { instituteAdminRoutes } from './modules/institute-admin/routes.js';
import { platformRoutes } from "./modules/platform/routes.js";
import { accessRoutes } from "./modules/access/routes.js";
import cookieParser from "cookie-parser";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { randomUUID } from "node:crypto";
import { HttpError, errorHandler } from "./shared/errors.js";
import { healthRoutes } from "./modules/health/routes.js";
import { discoveryRoutes } from "./modules/discovery/routes.js";
import { branchRoutes } from "./modules/branches/routes.js";
export function createApp({ db, origin, webRoot }) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    req.id = randomUUID();
    res.set("X-Request-Id", req.id);
    next();
  });
  app.use(webRoot ? helmet({contentSecurityPolicy:{directives:{
    imgSrc:["'self'","data:","blob:","https://res.cloudinary.com"],
    fontSrc:["'self'","data:"],
    connectSrc:["'self'"],
    mediaSrc:["'self'","blob:","https://res.cloudinary.com"],
    frameSrc:["'none'"],
    objectSrc:["'none'"]
  }}}) : helmet());
  app.use(cors({ origin, credentials: true }));
  app.use(
    rateLimit({
      windowMs: 60000,
      limit: 120,
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) =>
        res.status(429).json({
          error: {
            code: "RATE_LIMIT",
            message: "Too many requests",
            requestId: req.id,
          },
        }),
    }),
  );
  app.post("/api/v1/webhooks/razorpay", ...razorpayWebhook(db));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api/v1", privateApiProtection(origin));
  app.use("/api/v1/health", healthRoutes(db));
  app.use("/api/v1/institutes/:instituteId/online-fees", razorpayRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/academic-completion", completionRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/digital-library", digitalLibraryRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/operations", operationsRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/assessments", assessmentRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/fees", feeRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/timetable", timetableRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/attendance", attendanceRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/lms", lmsRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/media", mediaRoutes(db, origin));
    app.use(
    "/api/v1/public/admissions",
    publicAdmissionRoutes(db, origin)
  );

  app.use("/api/v1/institutes/:instituteId/employee-workspace", employeeWorkspaceRoutes(db));
  app.use("/api/v1/institutes/:instituteId/employee-access", employeeAccessRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/activation-invitations", invitationRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/portal", studentPortalRoutes(db));
  app.use("/api/v1/institutes/:instituteId/students", studentRoutes(db, origin));
  app.use(
    "/api/v1/institutes/:instituteId/admissions",
    admissionRoutes(db, origin)
  );

  app.use("/api/v1/public/hierarchy", publicHierarchyRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/hierarchy", hierarchyRoutes(db));
  app.use("/api/v1/public", discoveryRoutes(db));
  app.use("/api/v1/auth", recoveryRoutes(db, origin));
  app.use("/api/v1/auth", activationRoutes(db, origin));
  app.use("/api/v1/auth", accessRoutes(db, origin));
  app.use("/api/v1/platform/notifications", notificationRoutes(db,{platform:true}));
  app.use("/api/v1/institutes/:instituteId/notifications", notificationRoutes(db));
  app.use("/api/v1/platform/subscriptions", subscriptionRoutes(db, origin));
  app.use("/api/v1/platform", platformRoutes(db, origin));
  app.use('/api/v1/institutes/:instituteId/admin', instituteAdminRoutes(db, origin));
  app.use('/api/v1/institutes/:instituteId/academics', academicRoutes(db, origin));
  app.use("/api/v1/institutes/:instituteId/branches", branchRoutes(db, origin));
  if (webRoot) mountWebFrontend(app, webRoot);
  app.use((req, res, next) =>
    next(new HttpError(404, "NOT_FOUND", "Route not found")),
  );
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed")
      return next(new HttpError(400, "INVALID_JSON", "Invalid JSON"));
    if (err.type === "entity.too.large")
      return next(
        new HttpError(413, "BODY_TOO_LARGE", "Request body too large"),
      );
    next(err);
  });
  app.use(errorHandler);
  return app;
}

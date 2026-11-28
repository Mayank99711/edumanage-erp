import { Router } from "express";
import { HttpError } from "../../shared/errors.js";
import { requireAuth, requireTenantMembership, requireTenantRole } from "../access/authorization.js";
import { registerStudentDirectory } from "./routes/directory.js";
import { registerStudentLifecycle } from "./routes/lifecycle.js";
import { registerGuardianRoutes } from "./routes/guardians.js";
import { registerMembershipReauthorization } from "./routes/membership.js";

export function studentRoutes(db, origin) {
  const router = Router({ mergeParams: true });

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        req.get("origin") !== origin) {
      return next(new HttpError(
        403, "INVALID_ORIGIN", "Request origin is not allowed"
      ));
    }

    next();
  });

  router.use(requireAuth(db));
  router.use(requireTenantMembership(db));
  router.use(requireTenantRole("INSTITUTE_ADMIN"));

  registerStudentDirectory(router, db);
  registerStudentLifecycle(router, db);
  registerGuardianRoutes(router, db);
  registerMembershipReauthorization(router, db);

  router.use((error, req, res, next) => {
    if (["P2002", "P2034"].includes(error.code)) {
      return next(new HttpError(
        409, "REQUEST_CONFLICT",
        "Duplicate record or concurrent request"
      ));
    }

    next(error);
  });

  return router;
}

import { Router } from "express";

import { HttpError } from "../../shared/errors.js";

import {
  requireAuth,
  requireTenantMembership,
  requireTenantRole,
} from "../access/authorization.js";

import { requirePermission } from "../access/permissions.js";

import { branchService } from './services/branch.service.js';
import { branchController } from './controllers/branch.controller.js';

const wrap = (handler) => (req, res, next) =>
  Promise.resolve()
    .then(() => handler(req, res))
    .catch(next);

export function branchRoutes(db, origin) {
  const router = Router({ mergeParams: true });

  const controller = branchController(branchService(db));

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.get("origin") !== origin
    ) {
      return next(
        new HttpError(403, "INVALID_ORIGIN", "Request origin is not allowed"),
      );
    }

    next();
  });

  router.use(requireAuth(db));

  router.use(requireTenantMembership(db));

  // Until branch-level access scopes are implemented,
  // branch administration is restricted to Institute Admin.
  router.use(requireTenantRole("INSTITUTE_ADMIN"));

  router.get('/', requirePermission(db, 'branches.view'), wrap(controller.list));
  router.get('/:id', requirePermission(db, 'branches.view'), wrap(controller.get));
  router.post('/', requirePermission(db, 'branches.create'), wrap(controller.create));
  router.patch('/:id', requirePermission(db, 'branches.update'), wrap(controller.update));
  router.delete('/:id', requirePermission(db, 'branches.delete'), wrap(controller.deactivate));

  return router;
}

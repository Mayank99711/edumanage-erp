import { Router } from "express";
import rateLimit from "express-rate-limit";
import { HttpError } from "../../shared/errors.js";
import { activateAccount } from "./activation.js";

export function activationRoutes(db, origin) {
  const router = Router();

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (req.method === "POST" &&
        req.get("origin") !== origin) {
      return next(new HttpError(
        403,
        "INVALID_ORIGIN",
        "Request origin is not allowed"
      ));
    }

    next();
  });

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMITED",
        message: "Too many attempts. Try again later."
      }
    }
  });

  router.post(
    "/activate",
    limiter,
    activateAccount(db)
  );

  return router;
}

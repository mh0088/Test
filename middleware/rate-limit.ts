// src/middleware/rate-limit.ts
import { Request, Response, NextFunction } from "express";
import { rateLimitService } from "../services/rate-limit.service";
import { config } from "../config/env";

type RateLimitAction = keyof typeof config.rateLimit;

export const rateLimit = (action: RateLimitAction) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Use IP address as identifier
      const identifier =
        (req.headers["x-forwarded-for"] as string)?.split(",")[0] ||
        req.ip ||
        req.socket.remoteAddress ||
        "unknown";

      const result = await rateLimitService.check(identifier, action);

      // Add rate limit headers
      res.setHeader("X-RateLimit-Limit", config.rateLimit[action].max);
      res.setHeader("X-RateLimit-Remaining", result.remaining);
      res.setHeader("X-RateLimit-Reset", result.resetAt.toISOString());

      next();
    } catch (error) {
      next(error);
    }
  };
};

// User-based rate limiting (requires authentication)
export const userRateLimit = (action: RateLimitAction) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user;

      if (!user) {
        return next();
      }

      const identifier = `user:${user.id}`;
      const result = await rateLimitService.check(identifier, action);

      res.setHeader("X-RateLimit-Limit", config.rateLimit[action].max);
      res.setHeader("X-RateLimit-Remaining", result.remaining);
      res.setHeader("X-RateLimit-Reset", result.resetAt.toISOString());

      next();
    } catch (error) {
      next(error);
    }
  };
};

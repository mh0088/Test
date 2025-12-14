// src/services/rate-limit.service.ts
import { redis, rateLimitKeys } from "../config/redis";
import { RateLimitError } from "../utils/errors";
import { config } from "../config/env";

interface RateLimitConfig {
  max: number;
  windowMinutes: number;
  lockoutMinutes: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  lockedUntil?: Date;
}

export const rateLimitService = {
  check: async (
    identifier: string,
    action: keyof typeof config.rateLimit,
  ): Promise<RateLimitResult> => {
    const limitConfig = config.rateLimit[action];
    const key = rateLimitKeys[action](identifier);
    const lockKey = `${key}:lock`;

    // Check if locked
    const lockedUntil = await redis.get<number>(lockKey);
    if (lockedUntil && lockedUntil > Date.now()) {
      throw new RateLimitError(Math.ceil((lockedUntil - Date.now()) / 1000));
    }

    // Get current count
    const current = (await redis.get<number>(key)) || 0;
    const windowSeconds = limitConfig.windowMinutes * 60;

    if (current >= limitConfig.max) {
      // Lock the account
      const lockoutMs = limitConfig.lockoutMinutes * 60 * 1000;
      const lockUntil = Date.now() + lockoutMs;
      await redis.setex(lockKey, limitConfig.lockoutMinutes * 60, lockUntil);

      throw new RateLimitError(limitConfig.lockoutMinutes * 60);
    }

    // Increment counter
    const newCount = await redis.incr(key);
    if (newCount === 1) {
      await redis.expire(key, windowSeconds);
    }

    const ttl = await redis.ttl(key);
    const resetAt = new Date(Date.now() + ttl * 1000);

    return {
      allowed: true,
      remaining: Math.max(0, limitConfig.max - newCount),
      resetAt,
    };
  },

  reset: async (
    identifier: string,
    action: keyof typeof config.rateLimit,
  ): Promise<void> => {
    const key = rateLimitKeys[action](identifier);
    const lockKey = `${key}:lock`;

    await redis.del(key);
    await redis.del(lockKey);
  },
};

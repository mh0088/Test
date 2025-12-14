// src/config/redis.ts
import { Redis } from "@upstash/redis";
import { config } from "./env";

export const redis = new Redis({
  url: config.redis.url,
  token: config.redis.token,
});

// Rate limit key generators
export const rateLimitKeys = {
  login: (identifier: string) => `ratelimit:login:${identifier}`,
  register: (identifier: string) => `ratelimit:register:${identifier}`,
  passwordReset: (identifier: string) =>
    `ratelimit:password-reset:${identifier}`,
  emailVerification: (identifier: string) =>
    `ratelimit:email-verify:${identifier}`,
  magicLink: (identifier: string) => `ratelimit:magic-link:${identifier}`,
  session: (userId: string) => `session:${userId}`,
  blacklist: (token: string) => `blacklist:${token}`,
} as const;

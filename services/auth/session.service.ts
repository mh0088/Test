// src/services/auth/session.service.ts
import { sessionQueries } from "../../db/queries/sessions";
import { userQueries } from "../../db/queries/users";
import { redis, rateLimitKeys } from "../../config/redis";
import { NotFoundError } from "../../utils/errors";

export const sessionService = {
  getUserSessions: async (userId: string) => {
    const sessions = await sessionQueries.findByUserId(userId);

    return sessions.map((session) => ({
      id: session.id,
      createdAt: session.createdAt,
      expires: session.expires,
      isCurrentSession: false, // Can be enhanced with current session detection
    }));
  },

  revokeSession: async (userId: string, sessionId: string) => {
    const sessions = await sessionQueries.findByUserId(userId);
    const session = sessions.find((s) => s.id === sessionId);

    if (!session) {
      throw new NotFoundError("Session");
    }

    await sessionQueries.deleteById(sessionId);

    return { message: "Session revoked successfully" };
  },

  revokeAllSessions: async (userId: string, exceptSessionToken?: string) => {
    if (exceptSessionToken) {
      const sessions = await sessionQueries.findByUserId(userId);

      for (const session of sessions) {
        if (session.sessionToken !== exceptSessionToken) {
          await sessionQueries.deleteById(session.id);
        }
      }
    } else {
      await sessionQueries.deleteByUserId(userId);
    }

    return { message: "All sessions revoked successfully" };
  },

  cleanupExpiredSessions: async (): Promise<number> => {
    return await sessionQueries.deleteExpired();
  },

  blacklistToken: async (token: string, expiresIn: number): Promise<void> => {
    const key = rateLimitKeys.blacklist(token);
    await redis.setex(key, expiresIn, "1");
  },

  isTokenBlacklisted: async (token: string): Promise<boolean> => {
    const key = rateLimitKeys.blacklist(token);
    const result = await redis.get(key);
    return result !== null;
  },
};

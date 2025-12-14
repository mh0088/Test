import { db } from "../../config/database";
import { sessions, type Session } from "../schema";
import { eq, and, gt, lt } from "drizzle-orm";

export const sessionQueries = {
  create: async (
    userId: string,
    sessionToken: string,
    expiresAt: Date,
  ): Promise<Session> => {
    const [session] = await db
      .insert(sessions)
      .values({
        userId,
        sessionToken,
        expires: expiresAt,
      })
      .returning();
    return session;
  },

  findByToken: async (sessionToken: string): Promise<Session | undefined> => {
    const [session] = await db
      .select()
      .from(sessions)
      .where(
        and(
          eq(sessions.sessionToken, sessionToken),
          gt(sessions.expires, new Date()),
        ),
      )
      .limit(1);
    return session;
  },

  findByUserId: async (userId: string): Promise<Session[]> => {
    return db
      .select()
      .from(sessions)
      .where(and(eq(sessions.userId, userId), gt(sessions.expires, new Date())))
      .orderBy(sessions.createdAt);
  },

  deleteById: async (id: string): Promise<void> => {
    await db.delete(sessions).where(eq(sessions.id, id));
  },

  deleteByToken: async (sessionToken: string): Promise<void> => {
    await db.delete(sessions).where(eq(sessions.sessionToken, sessionToken));
  },

  deleteByUserId: async (userId: string): Promise<void> => {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  },

  deleteExpired: async (): Promise<number> => {
    const result = await db
      .delete(sessions)
      .where(lt(sessions.expires, new Date()));
    return (result as any).rowCount || 0;
  },
};

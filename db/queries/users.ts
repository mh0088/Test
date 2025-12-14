// src/db/queries/users.ts
import { db } from "../../config/database";
import { users, type User, type NewUser } from "../schema";
import { eq, and, isNull, sql } from "drizzle-orm";

export const userQueries = {
  findById: async (id: string): Promise<User | undefined> => {
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
      .limit(1);
    return user;
  },

  findByEmail: async (email: string): Promise<User | undefined> => {
    const [user] = await db
      .select()
      .from(users)
      .where(
        and(
          eq(sql`LOWER(${users.email})`, email.toLowerCase()),
          isNull(users.deletedAt),
        ),
      )
      .limit(1);
    return user;
  },

  findByUsername: async (username: string): Promise<User | undefined> => {
    const [user] = await db
      .select()
      .from(users)
      .where(
        and(
          eq(sql`LOWER(${users.username})`, username.toLowerCase()),
          isNull(users.deletedAt),
        ),
      )
      .limit(1);
    return user;
  },

  create: async (data: NewUser): Promise<User> => {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  },

  updateById: async (
    id: string,
    data: Partial<NewUser>,
  ): Promise<User | undefined> => {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
      .returning();
    return user;
  },

  updateLastActive: async (id: string): Promise<void> => {
    await db
      .update(users)
      .set({ lastActiveAt: new Date() })
      .where(eq(users.id, id));
  },

  verifyEmail: async (id: string): Promise<User | undefined> => {
    const [user] = await db
      .update(users)
      .set({ emailVerified: new Date(), updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  },

  updatePassword: async (
    id: string,
    passwordHash: string,
  ): Promise<User | undefined> => {
    const [user] = await db
      .update(users)
      .set({
        passwordHash,
        hasPassword: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  },

  softDelete: async (id: string): Promise<void> => {
    await db
      .update(users)
      .set({
        deletedAt: new Date(),
        status: "deleted",
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));
  },

  emailExists: async (email: string): Promise<boolean> => {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(
        and(
          eq(sql`LOWER(${users.email})`, email.toLowerCase()),
          isNull(users.deletedAt),
        ),
      );
    return result.count > 0;
  },

  usernameExists: async (username: string): Promise<boolean> => {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(
        and(
          eq(sql`LOWER(${users.username})`, username.toLowerCase()),
          isNull(users.deletedAt),
        ),
      );
    return result.count > 0;
  },
};

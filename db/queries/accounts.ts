// src/db/queries/accounts.ts
import { db } from "../../config/database";
import { accounts, type Account } from "../schema";
import { eq, and } from "drizzle-orm";

export const accountQueries = {
  findByProvider: async (
    provider: string,
    providerAccountId: string,
  ): Promise<Account | undefined> => {
    const [account] = await db
      .select()
      .from(accounts)
      .where(
        and(
          eq(accounts.provider, provider),
          eq(accounts.providerAccountId, providerAccountId),
          eq(accounts.linkingStatus, "active"),
        ),
      )
      .limit(1);
    return account;
  },

  findByUserId: async (userId: string): Promise<Account[]> => {
    return db
      .select()
      .from(accounts)
      .where(
        and(eq(accounts.userId, userId), eq(accounts.linkingStatus, "active")),
      );
  },

  create: async (data: {
    userId: string;
    type: string;
    provider: string;
    providerAccountId: string;
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    isPrimary?: boolean;
  }): Promise<Account> => {
    const [account] = await db.insert(accounts).values(data).returning();
    return account;
  },

  updateTokens: async (
    id: string,
    accessToken: string,
    refreshToken?: string,
    expiresAt?: number,
  ): Promise<Account | undefined> => {
    const [account] = await db
      .update(accounts)
      .set({
        accessToken,
        refreshToken,
        expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, id))
      .returning();
    return account;
  },

  unlink: async (userId: string, provider: string): Promise<void> => {
    await db
      .update(accounts)
      .set({ linkingStatus: "revoked", updatedAt: new Date() })
      .where(and(eq(accounts.userId, userId), eq(accounts.provider, provider)));
  },

  delete: async (userId: string, provider: string): Promise<void> => {
    await db
      .delete(accounts)
      .where(and(eq(accounts.userId, userId), eq(accounts.provider, provider)));
  },
};

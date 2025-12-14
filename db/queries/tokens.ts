import { db } from "../../config/database";
import { verificationTokens, type VerificationToken } from "../schema";
import { eq, and, gt, lt, isNull } from "drizzle-orm";
import { randomBytes } from "crypto";

type TokenType =
  | "email_verification"
  | "password_reset"
  | "email_change"
  | "magic_link";

export const tokenQueries = {
  generate: (): string => {
    return randomBytes(32).toString("hex");
  },

  create: async (
    type: TokenType,
    email: string,
    expiresAt: Date,
    userId?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<VerificationToken> => {
    const token = tokenQueries.generate();

    const [verificationToken] = await db
      .insert(verificationTokens)
      .values({
        token,
        type,
        email,
        userId,
        expiresAt,
        ipAddress,
        userAgent,
      })
      .returning();

    return verificationToken;
  },

  findByToken: async (
    token: string,
    type?: TokenType,
  ): Promise<VerificationToken | undefined> => {
    const conditions = [
      eq(verificationTokens.token, token),
      gt(verificationTokens.expiresAt, new Date()),
      isNull(verificationTokens.usedAt),
    ];

    if (type) {
      conditions.push(eq(verificationTokens.type, type));
    }

    const [verificationToken] = await db
      .select()
      .from(verificationTokens)
      .where(and(...conditions))
      .limit(1);

    return verificationToken;
  },

  markAsUsed: async (id: string): Promise<void> => {
    await db
      .update(verificationTokens)
      .set({ usedAt: new Date() })
      .where(eq(verificationTokens.id, id));
  },

  deleteByUserId: async (userId: string, type?: TokenType): Promise<void> => {
    const conditions = [eq(verificationTokens.userId, userId)];

    if (type) {
      conditions.push(eq(verificationTokens.type, type));
    }

    await db.delete(verificationTokens).where(and(...conditions));
  },

  deleteExpired: async (): Promise<number> => {
    const result = await db
      .delete(verificationTokens)
      .where(
        and(
          lt(verificationTokens.expiresAt, new Date()),
          isNull(verificationTokens.usedAt),
        ),
      );
    return (result as any).rowCount || 0;
  },
};

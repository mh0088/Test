import { Request, Response, NextFunction } from "express";
import { db } from "../config/database";
import { users, sessions } from "../db/schema";
import { eq, and, gt } from "drizzle-orm";
import { AppError } from "../utils/errors";
import type { AuthUser, AuthenticatedRequest } from "../types/express";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sessionToken = req.headers["x-session-token"] as string;

    if (!sessionToken) {
      throw new AppError(401, "Authentication required");
    }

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

    if (!session) {
      throw new AppError(401, "Invalid or expired session");
    }

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        role: users.role,
        emailVerified: users.emailVerified,
      })
      .from(users)
      .where(and(eq(users.id, session.userId), eq(users.status, "active")))
      .limit(1);

    if (!user) {
      throw new AppError(401, "User not found or account suspended");
    }

    req.user = user as AuthUser;
    next();
  } catch (error) {
    next(error);
  }
}

export function isAuthenticated(req: Request): req is AuthenticatedRequest {
  return req.user !== undefined;
}

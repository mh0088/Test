import { Request } from "express";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: "user" | "admin" | "moderator";
  emailVerified: Date | null;
}

export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};

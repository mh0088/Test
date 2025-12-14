// src/services/security.service.ts
import { db } from "../config/database";
import { securityLogs } from "../db/schema";
import { Request } from "express";

type SecurityEventType =
  | "login_success"
  | "login_failed"
  | "logout"
  | "password_changed"
  | "password_reset_requested"
  | "password_reset_completed"
  | "email_verified"
  | "email_changed"
  | "account_linked"
  | "account_unlinked"
  | "session_invalidated"
  | "suspicious_activity"
  | "account_locked"
  | "account_unlocked";

interface SecurityLogData {
  userId?: string;
  eventType: SecurityEventType;
  description?: string;
  ipAddress?: string;
  userAgent?: string;
  deviceFingerprint?: string;
  metadata?: Record<string, any>;
  success?: boolean;
  errorMessage?: string;
}

export const securityService = {
  log: async (data: SecurityLogData): Promise<void> => {
    await db.insert(securityLogs).values({
      userId: data.userId,
      eventType: data.eventType,
      description: data.description,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      deviceFingerprint: data.deviceFingerprint,
      metadata: data.metadata ? JSON.stringify(data.metadata) : null,
      success: data.success ?? true,
      errorMessage: data.errorMessage,
    });
  },

  extractRequestInfo: (req: Request) => ({
    ipAddress:
      (req.headers["x-forwarded-for"] as string)?.split(",")[0] ||
      req.ip ||
      req.socket.remoteAddress,
    userAgent: req.headers["user-agent"],
    deviceFingerprint: req.headers["x-device-fingerprint"] as
      | string
      | undefined,
  }),

  logLogin: async (
    userId: string,
    req: Request,
    success: boolean,
    errorMessage?: string,
  ) => {
    const requestInfo = securityService.extractRequestInfo(req);
    await securityService.log({
      userId,
      eventType: success ? "login_success" : "login_failed",
      description: success
        ? "User logged in successfully"
        : "Login attempt failed",
      ...requestInfo,
      success,
      errorMessage,
    });
  },

  logLogout: async (userId: string, req: Request) => {
    const requestInfo = securityService.extractRequestInfo(req);
    await securityService.log({
      userId,
      eventType: "logout",
      description: "User logged out",
      ...requestInfo,
    });
  },

  logPasswordChange: async (userId: string, req: Request) => {
    const requestInfo = securityService.extractRequestInfo(req);
    await securityService.log({
      userId,
      eventType: "password_changed",
      description: "User changed password",
      ...requestInfo,
    });
  },

  logPasswordResetRequest: async (
    userId: string,
    email: string,
    req: Request,
  ) => {
    const requestInfo = securityService.extractRequestInfo(req);
    await securityService.log({
      userId,
      eventType: "password_reset_requested",
      description: "Password reset requested",
      metadata: { email },
      ...requestInfo,
    });
  },

  logEmailVerification: async (userId: string, req: Request) => {
    const requestInfo = securityService.extractRequestInfo(req);
    await securityService.log({
      userId,
      eventType: "email_verified",
      description: "Email address verified",
      ...requestInfo,
    });
  },

  logSuspiciousActivity: async (
    userId: string | undefined,
    description: string,
    req: Request,
  ) => {
    const requestInfo = securityService.extractRequestInfo(req);
    await securityService.log({
      userId,
      eventType: "suspicious_activity",
      description,
      ...requestInfo,
      success: false,
    });
  },
};

// src/services/auth/magic-link.service.ts
import { userQueries } from "../../db/queries/users";
import { tokenQueries } from "../../db/queries/tokens";
import { sessionQueries } from "../../db/queries/sessions";
import { jwtUtils } from "../../utils/jwt";
import { ValidationError, NotFoundError } from "../../utils/errors";
import { emailService } from "../email.service";
import { securityService } from "../security.service";
import { Request } from "express";
import { randomBytes } from "crypto";

export const magicLinkService = {
  sendMagicLink: async (email: string, req: Request) => {
    const user = await userQueries.findByEmail(email);

    if (!user) {
      // Don't reveal if email exists
      return {
        message:
          "If an account exists with that email, a magic link has been sent",
      };
    }

    if (user.status !== "active") {
      return {
        message:
          "If an account exists with that email, a magic link has been sent",
      };
    }

    // Delete old magic link tokens
    await tokenQueries.deleteByUserId(user.id, "magic_link");

    // Create magic link token
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    const requestInfo = securityService.extractRequestInfo(req);

    const token = await tokenQueries.create(
      "magic_link",
      user.email,
      expiresAt,
      user.id,
      requestInfo.ipAddress,
      requestInfo.userAgent,
    );

    // Send email
    await emailService.sendMagicLinkEmail(user.email, token.token);

    // Log request
    await securityService.log({
      userId: user.id,
      eventType: "login_success",
      description: "Magic link requested",
      ...requestInfo,
    });

    return {
      message:
        "If an account exists with that email, a magic link has been sent",
    };
  },

  verifyMagicLink: async (token: string, req: Request) => {
    // Find token
    const magicToken = await tokenQueries.findByToken(token, "magic_link");

    if (!magicToken || !magicToken.userId) {
      throw new ValidationError("Invalid or expired magic link");
    }

    // Get user
    const user = await userQueries.findById(magicToken.userId);

    if (!user || user.status !== "active") {
      throw new ValidationError("Invalid or expired magic link");
    }

    // Mark token as used
    await tokenQueries.markAsUsed(magicToken.id);

    // Generate tokens
    const accessToken = jwtUtils.generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const refreshToken = jwtUtils.generateRefreshToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Create session
    const sessionToken = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await sessionQueries.create(user.id, sessionToken, expiresAt);

    // Update last active
    await userQueries.updateLastActive(user.id);

    // Log successful login
    await securityService.log({
      userId: user.id,
      eventType: "login_success",
      description: "Logged in via magic link",
      ...securityService.extractRequestInfo(req),
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
        role: user.role,
        emailVerified: user.emailVerified,
      },
      tokens: {
        accessToken,
        refreshToken,
        sessionToken,
      },
    };
  },
};

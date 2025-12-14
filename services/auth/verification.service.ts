// src/services/auth/verification.service.ts
import { userQueries } from "../../db/queries/users";
import { tokenQueries } from "../../db/queries/tokens";
import { ValidationError, NotFoundError } from "../../utils/errors";
import { emailService } from "../email.service";
import { securityService } from "../security.service";
import { Request } from "express";

export const verificationService = {
  sendVerificationEmail: async (userId: string, req: Request) => {
    const user = await userQueries.findById(userId);

    if (!user) {
      throw new NotFoundError("User");
    }

    if (user.emailVerified) {
      throw new ValidationError("Email already verified");
    }

    // Delete old tokens
    await tokenQueries.deleteByUserId(userId, "email_verification");

    // Create new token
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const requestInfo = securityService.extractRequestInfo(req);

    const token = await tokenQueries.create(
      "email_verification",
      user.email,
      expiresAt,
      user.id,
      requestInfo.ipAddress,
      requestInfo.userAgent,
    );

    // Send email
    await emailService.sendVerificationEmail(
      user.email,
      token.token,
      user.username,
    );

    return { message: "Verification email sent" };
  },

  verifyEmail: async (token: string, req: Request) => {
    // Find token
    const verificationToken = await tokenQueries.findByToken(
      token,
      "email_verification",
    );

    if (!verificationToken) {
      throw new ValidationError("Invalid or expired verification token");
    }

    if (!verificationToken.userId) {
      throw new ValidationError("Invalid verification token");
    }

    // Verify user
    const user = await userQueries.verifyEmail(verificationToken.userId);

    if (!user) {
      throw new NotFoundError("User");
    }

    // Mark token as used
    await tokenQueries.markAsUsed(verificationToken.id);

    // Log verification
    await securityService.logEmailVerification(user.id, req);

    return {
      message: "Email verified successfully",
      user: {
        id: user.id,
        email: user.email,
        emailVerified: user.emailVerified,
      },
    };
  },
};

// src/services/auth/password.service.ts
import { userQueries } from "../../db/queries/users";
import { tokenQueries } from "../../db/queries/tokens";
import { sessionQueries } from "../../db/queries/sessions";
import { passwordUtils } from "../../utils/password";
import {
  ValidationError,
  NotFoundError,
  AuthenticationError,
} from "../../utils/errors";
import { emailService } from "../email.service";
import { securityService } from "../security.service";
import { Request } from "express";

export const passwordService = {
  requestPasswordReset: async (email: string, req: Request) => {
    const user = await userQueries.findByEmail(email);

    // Don't reveal if email exists (security best practice)
    if (!user) {
      return {
        message:
          "If an account exists with that email, a password reset link has been sent",
      };
    }

    // Check if user has password auth
    if (!user.hasPassword) {
      return {
        message:
          "If an account exists with that email, a password reset link has been sent",
      };
    }

    // Delete old tokens
    await tokenQueries.deleteByUserId(user.id, "password_reset");

    // Create reset token
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    const requestInfo = securityService.extractRequestInfo(req);

    const token = await tokenQueries.create(
      "password_reset",
      user.email,
      expiresAt,
      user.id,
      requestInfo.ipAddress,
      requestInfo.userAgent,
    );

    // Send reset email
    await emailService.sendPasswordResetEmail(
      user.email,
      token.token,
      user.username,
    );

    // Log request
    await securityService.logPasswordResetRequest(user.id, user.email, req);

    return {
      message:
        "If an account exists with that email, a password reset link has been sent",
    };
  },

  resetPassword: async (token: string, newPassword: string, req: Request) => {
    // Validate password
    const passwordValidation = passwordUtils.validate(newPassword);
    if (!passwordValidation.valid) {
      throw new ValidationError("Password does not meet requirements", {
        errors: passwordValidation.errors,
      });
    }

    // Find token
    const resetToken = await tokenQueries.findByToken(token, "password_reset");

    if (!resetToken || !resetToken.userId) {
      throw new ValidationError("Invalid or expired reset token");
    }

    // Hash new password
    const passwordHash = await passwordUtils.hash(newPassword);

    // Update password
    const user = await userQueries.updatePassword(
      resetToken.userId,
      passwordHash,
    );

    if (!user) {
      throw new NotFoundError("User");
    }

    // Mark token as used
    await tokenQueries.markAsUsed(resetToken.id);

    // Invalidate all sessions for security
    await sessionQueries.deleteByUserId(user.id);

    // Send confirmation email
    await emailService.sendPasswordChangedEmail(user.email, user.username);

    // Log password reset
    await securityService.log({
      userId: user.id,
      eventType: "password_reset_completed",
      description: "Password reset completed",
      ...securityService.extractRequestInfo(req),
    });

    return {
      message:
        "Password reset successfully. Please log in with your new password.",
    };
  },

  changePassword: async (
    userId: string,
    currentPassword: string,
    newPassword: string,
    req: Request,
  ) => {
    // Get user
    const user = await userQueries.findById(userId);

    if (!user) {
      throw new NotFoundError("User");
    }

    // Verify current password
    if (!user.passwordHash) {
      throw new ValidationError("No password set for this account");
    }

    const isValidPassword = await passwordUtils.verify(
      currentPassword,
      user.passwordHash,
    );

    if (!isValidPassword) {
      throw new AuthenticationError("Current password is incorrect");
    }

    // Validate new password
    const passwordValidation = passwordUtils.validate(newPassword);
    if (!passwordValidation.valid) {
      throw new ValidationError("New password does not meet requirements", {
        errors: passwordValidation.errors,
      });
    }

    // Check if new password is same as current
    const isSamePassword = await passwordUtils.verify(
      newPassword,
      user.passwordHash,
    );
    if (isSamePassword) {
      throw new ValidationError(
        "New password must be different from current password",
      );
    }

    // Hash new password
    const passwordHash = await passwordUtils.hash(newPassword);

    // Update password
    await userQueries.updatePassword(user.id, passwordHash);

    // Send confirmation email
    await emailService.sendPasswordChangedEmail(user.email, user.username);

    // Log password change
    await securityService.logPasswordChange(user.id, req);

    return { message: "Password changed successfully" };
  },
};

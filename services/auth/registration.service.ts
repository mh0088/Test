// src/services/auth/registration.service.ts
import { userQueries } from "../../db/queries/users";
import { tokenQueries } from "../../db/queries/tokens";
import { passwordUtils } from "../../utils/password";
import { ValidationError } from "../../utils/errors";
import { emailService } from "../email.service";
import { securityService } from "../security.service";
import { Request } from "express";

export const registrationService = {
  register: async (
    email: string,
    password: string,
    username: string,
    displayName: string,
    req: Request,
  ) => {
    // Validate password strength
    const passwordValidation = passwordUtils.validate(password);
    if (!passwordValidation.valid) {
      throw new ValidationError("Password does not meet requirements", {
        errors: passwordValidation.errors,
      });
    }

    // Check if email exists
    const emailExists = await userQueries.emailExists(email);
    if (emailExists) {
      throw new ValidationError("Email already registered");
    }

    // Check if username exists
    const usernameExists = await userQueries.usernameExists(username);
    if (usernameExists) {
      throw new ValidationError("Username already taken");
    }

    // Hash password
    const passwordHash = await passwordUtils.hash(password);

    // Create user
    const user = await userQueries.create({
      email: email.toLowerCase(),
      passwordHash,
      username,
      displayName,
      hasPassword: true,
      primaryAuthMethod: "email",
    });

    // Create verification token
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const requestInfo = securityService.extractRequestInfo(req);

    const verificationToken = await tokenQueries.create(
      "email_verification",
      user.email,
      expiresAt,
      user.id,
      requestInfo.ipAddress,
      requestInfo.userAgent,
    );

    // Send verification email
    await emailService.sendVerificationEmail(
      user.email,
      verificationToken.token,
      user.username,
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        emailVerified: user.emailVerified,
      },
      message:
        "Registration successful. Please check your email to verify your account.",
    };
  },
};

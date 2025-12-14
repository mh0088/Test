// src/services/auth/login.service.ts
import { userQueries } from "../../db/queries/users";
import { sessionQueries } from "../../db/queries/sessions";
import { passwordUtils } from "../../utils/password";
import { jwtUtils } from "../../utils/jwt";
import { AuthenticationError, ValidationError } from "../../utils/errors";
import { securityService } from "../security.service";
import { Request } from "express";
import { randomBytes } from "crypto";

export const loginService = {
  login: async (email: string, password: string, req: Request) => {
    // Find user
    const user = await userQueries.findByEmail(email);

    if (!user) {
      await securityService.log({
        eventType: "login_failed",
        description: "Login attempt with non-existent email",
        ...securityService.extractRequestInfo(req),
        metadata: { email },
        success: false,
        errorMessage: "Invalid credentials",
      });
      throw new AuthenticationError("Invalid email or password");
    }

    // Check if account is active
    if (user.status !== "active") {
      await securityService.logLogin(
        user.id,
        req,
        false,
        `Account status: ${user.status}`,
      );
      throw new AuthenticationError(`Account is ${user.status}`);
    }

    // Verify password
    if (!user.passwordHash) {
      await securityService.logLogin(user.id, req, false, "No password set");
      throw new AuthenticationError("Please use OAuth to sign in");
    }

    const isValidPassword = await passwordUtils.verify(
      password,
      user.passwordHash,
    );

    if (!isValidPassword) {
      await securityService.logLogin(user.id, req, false, "Invalid password");
      throw new AuthenticationError("Invalid email or password");
    }

    // Check email verification (optional - remove if you want to allow unverified login)
    // if (!user.emailVerified) {
    //   throw new ValidationError('Please verify your email before logging in');
    // }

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
    await securityService.logLogin(user.id, req, true);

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

  logout: async (userId: string, sessionToken: string, req: Request) => {
    // Delete session
    await sessionQueries.deleteByToken(sessionToken);

    // Log logout
    await securityService.logLogout(userId, req);

    return { message: "Logged out successfully" };
  },

  logoutAll: async (userId: string, req: Request) => {
    // Delete all sessions
    await sessionQueries.deleteByUserId(userId);

    // Log logout
    await securityService.log({
      userId,
      eventType: "session_invalidated",
      description: "All sessions invalidated",
      ...securityService.extractRequestInfo(req),
    });

    return { message: "Logged out from all devices" };
  },

  refreshToken: async (refreshToken: string) => {
    // Verify refresh token
    const payload = jwtUtils.verifyRefreshToken(refreshToken);

    // Get user
    const user = await userQueries.findById(payload.userId);

    if (!user || user.status !== "active") {
      throw new AuthenticationError("Invalid refresh token");
    }

    // Generate new access token
    const newAccessToken = jwtUtils.generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken: newAccessToken,
    };
  },

  getCurrentUser: async (userId: string) => {
    const user = await userQueries.findById(userId);

    if (!user) {
      throw new AuthenticationError("User not found");
    }

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      bio: user.bio,
      avatar: user.avatar,
      coverImage: user.coverImage,
      role: user.role,
      emailVerified: user.emailVerified,
      totalPoints: user.totalPoints,
      level: user.level,
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      createdAt: user.createdAt,
    };
  },
};

// src/services/auth/oauth.service.ts
import { userQueries } from "../../db/queries/users";
import { accountQueries } from "../../db/queries/accounts";
import { sessionQueries } from "../../db/queries/sessions";
import { jwtUtils } from "../../utils/jwt";
import { ValidationError, NotFoundError } from "../../utils/errors";
import { securityService } from "../security.service";
import { Request } from "express";
import { randomBytes } from "crypto";

interface OAuthProfile {
  provider: string;
  providerId: string;
  email: string;
  name?: string;
  username?: string;
  avatar?: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
}

export const oauthService = {
  handleOAuthCallback: async (profile: OAuthProfile, req: Request) => {
    // Check if account exists
    let account = await accountQueries.findByProvider(
      profile.provider,
      profile.providerId,
    );

    if (account) {
      // Existing OAuth account - login
      const user = await userQueries.findById(account.userId);

      if (!user || user.status !== "active") {
        throw new ValidationError("Account is not active");
      }

      // Update OAuth tokens
      await accountQueries.updateTokens(
        account.id,
        profile.accessToken,
        profile.refreshToken,
        profile.expiresAt,
      );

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
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      await sessionQueries.create(user.id, sessionToken, expiresAt);

      // Update last active
      await userQueries.updateLastActive(user.id);

      // Log login
      await securityService.log({
        userId: user.id,
        eventType: "login_success",
        description: `Logged in via ${profile.provider}`,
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
        isNewUser: false,
      };
    }

    // Check if email exists (account linking scenario)
    const existingUser = await userQueries.findByEmail(profile.email);

    if (existingUser) {
      // Link OAuth to existing account
      await accountQueries.create({
        userId: existingUser.id,
        type: "oauth",
        provider: profile.provider,
        providerAccountId: profile.providerId,
        accessToken: profile.accessToken,
        refreshToken: profile.refreshToken,
        expiresAt: profile.expiresAt,
        isPrimary: !existingUser.hasPassword,
      });

      // Update primary auth method if no password
      if (!existingUser.hasPassword) {
        await userQueries.updateById(existingUser.id, {
          primaryAuthMethod: "oauth",
        });
      }

      // Generate tokens
      const accessToken = jwtUtils.generateAccessToken({
        userId: existingUser.id,
        email: existingUser.email,
        role: existingUser.role,
      });

      const refreshToken = jwtUtils.generateRefreshToken({
        userId: existingUser.id,
        email: existingUser.email,
        role: existingUser.role,
      });

      // Create session
      const sessionToken = randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      await sessionQueries.create(existingUser.id, sessionToken, expiresAt);

      // Log account linking
      await securityService.log({
        userId: existingUser.id,
        eventType: "account_linked",
        description: `Linked ${profile.provider} account`,
        ...securityService.extractRequestInfo(req),
      });

      return {
        user: {
          id: existingUser.id,
          email: existingUser.email,
          username: existingUser.username,
          displayName: existingUser.displayName,
          avatar: existingUser.avatar,
          role: existingUser.role,
          emailVerified: existingUser.emailVerified,
        },
        tokens: {
          accessToken,
          refreshToken,
          sessionToken,
        },
        isNewUser: false,
        accountLinked: true,
      };
    }

    // Create new user
    const username =
      profile.username ||
      profile.email.split("@")[0] + "_" + randomBytes(4).toString("hex");

    const newUser = await userQueries.create({
      email: profile.email.toLowerCase(),
      username,
      displayName: profile.name || username,
      avatar: profile.avatar,
      emailVerified: new Date(), // OAuth emails are pre-verified
      primaryAuthMethod: "oauth",
      hasPassword: false,
    });

    // Create OAuth account
    await accountQueries.create({
      userId: newUser.id,
      type: "oauth",
      provider: profile.provider,
      providerAccountId: profile.providerId,
      accessToken: profile.accessToken,
      refreshToken: profile.refreshToken,
      expiresAt: profile.expiresAt,
      isPrimary: true,
    });

    // Generate tokens
    const accessToken = jwtUtils.generateAccessToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });

    const refreshToken = jwtUtils.generateRefreshToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });

    // Create session
    const sessionToken = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await sessionQueries.create(newUser.id, sessionToken, expiresAt);

    // Log registration
    await securityService.log({
      userId: newUser.id,
      eventType: "login_success",
      description: `Registered and logged in via ${profile.provider}`,
      ...securityService.extractRequestInfo(req),
    });

    return {
      user: {
        id: newUser.id,
        email: newUser.email,
        username: newUser.username,
        displayName: newUser.displayName,
        avatar: newUser.avatar,
        role: newUser.role,
        emailVerified: newUser.emailVerified,
      },
      tokens: {
        accessToken,
        refreshToken,
        sessionToken,
      },
      isNewUser: true,
    };
  },

  linkAccount: async (userId: string, profile: OAuthProfile, req: Request) => {
    // Check if OAuth account already linked to another user
    const existingAccount = await accountQueries.findByProvider(
      profile.provider,
      profile.providerId,
    );

    if (existingAccount && existingAccount.userId !== userId) {
      throw new ValidationError(
        "This OAuth account is already linked to another user",
      );
    }

    if (existingAccount && existingAccount.userId === userId) {
      throw new ValidationError(
        "This OAuth account is already linked to your account",
      );
    }

    // Link account
    await accountQueries.create({
      userId,
      type: "oauth",
      provider: profile.provider,
      providerAccountId: profile.providerId,
      accessToken: profile.accessToken,
      refreshToken: profile.refreshToken,
      expiresAt: profile.expiresAt,
    });

    // Log account linking
    await securityService.log({
      userId,
      eventType: "account_linked",
      description: `Linked ${profile.provider} account`,
      ...securityService.extractRequestInfo(req),
    });

    return { message: `${profile.provider} account linked successfully` };
  },

  unlinkAccount: async (userId: string, provider: string, req: Request) => {
    const user = await userQueries.findById(userId);

    if (!user) {
      throw new NotFoundError("User");
    }

    const accounts = await accountQueries.findByUserId(userId);
    const accountToUnlink = accounts.find((acc) => acc.provider === provider);

    if (!accountToUnlink) {
      throw new NotFoundError("OAuth account");
    }

    // Prevent unlinking if it's the only auth method
    if (!user.hasPassword && accounts.length === 1) {
      throw new ValidationError(
        "Cannot unlink the only authentication method. Please set a password first.",
      );
    }

    // Unlink account
    await accountQueries.unlink(userId, provider);

    // Log account unlinking
    await securityService.log({
      userId,
      eventType: "account_unlinked",
      description: `Unlinked ${provider} account`,
      ...securityService.extractRequestInfo(req),
    });

    return { message: `${provider} account unlinked successfully` };
  },

  getLinkedAccounts: async (userId: string) => {
    const accounts = await accountQueries.findByUserId(userId);

    return accounts.map((account) => ({
      provider: account.provider,
      linkedAt: account.createdAt,
      isPrimary: account.isPrimary,
    }));
  },
};

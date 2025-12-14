import { Router, Request, Response, NextFunction } from "express";
import { registrationService } from "../services/auth/registration.service";
import { loginService } from "../services/auth/login.service";
import { verificationService } from "../services/auth/verification.service";
import { passwordService } from "../services/auth/password.service";
import { magicLinkService } from "../services/auth/magic-link.service";
import { sessionService } from "../services/auth/session.service";
import { oauthService } from "../services/auth/oauth.service";
import { authenticate } from "../middleware/authenticate";
import { rateLimit } from "../middleware/rate-limit";
import { validate } from "../middleware/validate";
import { authSchemas } from "../utils/validation";
import { config } from "../config/env";
import passport from "../config/oauth";
import type { AuthenticatedRequest } from "../types/express";

const router = Router();

router.post(
  "/register",
  rateLimit("register"),
  validate(authSchemas.register),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, username, displayName } = req.body;
      const result = await registrationService.register(
        email,
        password,
        username,
        displayName,
        req,
      );
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/login",
  rateLimit("login"),
  validate(authSchemas.login),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;
      const result = await loginService.login(email, password, req);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/logout",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const sessionToken = req.headers["x-session-token"] as string;
      const result = await loginService.logout(
        authReq.user.id,
        sessionToken,
        req,
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/logout-all",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const result = await loginService.logoutAll(authReq.user.id, req);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/refresh",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refreshToken } = req.body;
      const result = await loginService.refreshToken(refreshToken);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/me",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const result = await loginService.getCurrentUser(authReq.user.id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/verify-email",
  authenticate,
  rateLimit("emailVerification"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const result = await verificationService.sendVerificationEmail(
        authReq.user.id,
        req,
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/verify-email/confirm",
  validate(authSchemas.verifyEmail),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token } = req.body;
      const result = await verificationService.verifyEmail(token, req);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/forgot-password",
  rateLimit("passwordReset"),
  validate(authSchemas.forgotPassword),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;
      const result = await passwordService.requestPasswordReset(email, req);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/reset-password",
  validate(authSchemas.resetPassword),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, password } = req.body;
      const result = await passwordService.resetPassword(token, password, req);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/change-password",
  authenticate,
  validate(authSchemas.changePassword),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const { currentPassword, newPassword } = req.body;
      const result = await passwordService.changePassword(
        authReq.user.id,
        currentPassword,
        newPassword,
        req,
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/magic-link",
  rateLimit("magicLink"),
  validate(authSchemas.magicLink),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;
      const result = await magicLinkService.sendMagicLink(email, req);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/magic-link/verify",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token } = req.query;
      const result = await magicLinkService.verifyMagicLink(
        token as string,
        req,
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/sessions",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const result = await sessionService.getUserSessions(authReq.user.id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  "/sessions/:id",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const result = await sessionService.revokeSession(
        authReq.user.id,
        req.params.id,
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/oauth/google",
  passport.authenticate("google", {
    session: false,
    scope: ["profile", "email"],
  }),
);

router.get(
  "/oauth/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: `${config.app.url}/login?error=oauth_failed`,
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const oauthProfile = req.user as any;
      const result = await oauthService.handleOAuthCallback(oauthProfile, req);

      const queryParams = new URLSearchParams({
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
        sessionToken: result.tokens.sessionToken,
        isNewUser: result.isNewUser.toString(),
      });

      res.redirect(`${config.app.url}/auth/callback?${queryParams.toString()}`);
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/oauth/github",
  passport.authenticate("github", {
    session: false,
    scope: ["user:email"],
  }),
);

router.get(
  "/oauth/github/callback",
  passport.authenticate("github", {
    session: false,
    failureRedirect: `${config.app.url}/login?error=oauth_failed`,
  }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const oauthProfile = req.user as any;
      const result = await oauthService.handleOAuthCallback(oauthProfile, req);

      const queryParams = new URLSearchParams({
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
        sessionToken: result.tokens.sessionToken,
        isNewUser: result.isNewUser.toString(),
      });

      res.redirect(`${config.app.url}/auth/callback?${queryParams.toString()}`);
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/accounts",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const result = await oauthService.getLinkedAccounts(authReq.user.id);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  "/accounts/:provider",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const result = await oauthService.unlinkAccount(
        authReq.user.id,
        req.params.provider,
        req,
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/oauth/:provider/link",
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const { provider } = req.params;
      const { accessToken, providerId, email, name, avatar } = req.body;

      const profile = {
        provider,
        providerId,
        email,
        name,
        avatar,
        accessToken,
      };

      const result = await oauthService.linkAccount(
        authReq.user.id,
        profile,
        req,
      );
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

export default router;

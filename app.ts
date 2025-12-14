// src/app.ts
import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import session from "express-session";
import passport from "./config/oauth";
import { config } from "./config/env";
import authRoutes from "./routes/auth.routes";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";

export const createApp = (): Application => {
  const app = express();

  // ==================== TRUST PROXY (for Vercel/Railway/etc) ====================
  app.set("trust proxy", 1);

  // ==================== SECURITY MIDDLEWARE ====================
  app.use(
    helmet({
      contentSecurityPolicy:
        config.server.env === "production"
          ? {
              directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                scriptSrc: ["'self'"],
                imgSrc: ["'self'", "data:", "https:"],
              },
            }
          : false,
      hsts:
        config.server.env === "production"
          ? {
              maxAge: 31536000,
              includeSubDomains: true,
              preload: true,
            }
          : false,
    }),
  );

  // ==================== CORS ====================
  const allowedOrigins =
    config.server.env === "production"
      ? [config.app.url, process.env.FRONTEND_URL].filter(Boolean)
      : [
          "http://localhost:3000",
          "http://localhost:5173",
          "http://localhost:5174",
          "https://v0-api-testing-tool-design.vercel.app",
          "https://**.vercel.app",
        ];

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, Postman, etc.)
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error("Not allowed by CORS"));
        }
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Session-Token",
        "X-Device-Fingerprint",
      ],
    }),
  );

  // ==================== SESSION (for OAuth) ====================
  app.use(
    session({
      secret: config.jwt.secret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: config.server.env === "production",
        httpOnly: true,
        maxAge: 10 * 60 * 1000, // 10 minutes
        sameSite: config.server.env === "production" ? "none" : "lax",
      },
    }),
  );

  // ==================== PASSPORT ====================
  app.use(passport.initialize());
  app.use(passport.session());

  // ==================== BODY PARSERS ====================
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // ==================== LOGGING ====================
  if (config.server.env === "development") {
    app.use(morgan("dev"));
  } else {
    app.use(morgan("combined"));
  }

  // ==================== HEALTH CHECK ====================
  app.get("/health", (req, res) => {
    res.json({
      success: true,
      data: {
        status: "healthy",
        timestamp: new Date().toISOString(),
        environment: config.server.env,
        version: process.env.npm_package_version || "1.0.0",
        oauthEnabled: {
          google: !!(
            config.oauth.google.clientId && config.oauth.google.clientSecret
          ),
          github: !!(
            config.oauth.github.clientId && config.oauth.github.clientSecret
          ),
        },
      },
    });
  });

  // ==================== API INFO ====================
  app.get("/", (req, res) => {
    res.json({
      name: "Habit Builder Authentication API",
      version: "1.0.0",
      description: "Production-ready authentication system",
      endpoints: {
        health: "/health",
        docs: "/api/docs",
        auth: "/api/auth",
      },
    });
  });

  // ==================== API ROUTES ====================
  app.use("/api/auth", authRoutes);

  // ==================== ERROR HANDLING ====================
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export default createApp;

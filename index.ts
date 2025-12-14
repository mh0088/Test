import express from "express";
import type { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import session from "express-session";
import passport from "./config/oauth";
import { config } from "./config/env";
import authRoutes from "./routes/auth.routes";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";

const app: Application = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  }),
);

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Session-Token",
      "X-Device-Fingerprint",
    ],
  }),
);

app.use(
  session({
    secret: config.jwt.secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: config.server.env === "production",
      httpOnly: true,
      maxAge: 10 * 60 * 1000,
    },
  }),
);

app.use(passport.initialize());
app.use(passport.session());

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

if (config.server.env === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

app.get("/health", (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      status: "healthy",
      timestamp: new Date().toISOString(),
      environment: config.server.env,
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

app.use("/api/auth", authRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  try {
    app.listen(config.server.port, "0.0.0.0", () => {
      console.log("Server started successfully!");
      console.log(`Environment: ${config.server.env}`);
      console.log(`Server running on port ${config.server.port}`);
      console.log(`API URL: http://0.0.0.0:${config.server.port}`);
      console.log(`Email from: ${config.email.from}`);
      console.log("OAuth Providers:");
      console.log(
        `   Google: ${config.oauth.google.clientId ? "Enabled" : "Disabled"}`,
      );
      console.log(
        `   GitHub: ${config.oauth.github.clientId ? "Enabled" : "Disabled"}`,
      );
      console.log("All systems operational");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

export default app;

import "dotenv/config";

export const config = {
  server: {
    env: process.env.NODE_ENV || "development",
    port: parseInt(process.env.PORT || "5000", 10),
  },
  database: {
    url: process.env.DATABASE_URL || "",
  },
  redis: {
    url: process.env.UPSTASH_REDIS_REST_URL || "",
    token: process.env.UPSTASH_REDIS_REST_TOKEN || "",
  },
  jwt: {
    secret: process.env.JWT_SECRET || "dev-secret-change-in-production",
    refreshSecret: process.env.JWT_REFRESH_SECRET || "dev-refresh-secret-change-in-production",
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  },
  email: {
    apiKey: process.env.RESEND_API_KEY || "",
    from: process.env.RESEND_FROM_EMAIL || "noreply@example.com",
  },
  app: {
    url: process.env.APP_URL || `https://${process.env.REPLIT_DEV_DOMAIN || "localhost:5000"}`,
    name: process.env.APP_NAME || "Habit Builder",
  },
  oauth: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID || "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET || "",
    },
  },
  rateLimit: {
    login: { max: 5, windowMinutes: 15, lockoutMinutes: 30 },
    register: { max: 3, windowMinutes: 60, lockoutMinutes: 60 },
    passwordReset: { max: 3, windowMinutes: 60, lockoutMinutes: 60 },
    emailVerification: { max: 5, windowMinutes: 60, lockoutMinutes: 30 },
    magicLink: { max: 3, windowMinutes: 60, lockoutMinutes: 30 },
  },
} as const;

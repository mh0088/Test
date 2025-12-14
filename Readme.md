# 🔐 Complete OAuth Integration + Comprehensive README

I'll add **Google & GitHub OAuth** with proper implementation and create a detailed README.

---

## 📦 **1. Install OAuth Dependencies**

```bash
npm install passport passport-google-oauth20 passport-github2 express-session
npm install @types/passport @types/passport-google-oauth20 @types/passport-github2 @types/express-session -D
```

---

## 🔧 **2. OAuth Configuration**

```typescript
// src/config/oauth.ts
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { config } from './env';

// Google OAuth Strategy
if (config.oauth.google.clientId && config.oauth.google.clientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: config.oauth.google.clientId,
        clientSecret: config.oauth.google.clientSecret,
        callbackURL: `${config.app.url}/api/auth/oauth/google/callback`,
        scope: ['profile', 'email'],
      },
      (accessToken, refreshToken, profile, done) => {
        const oauthProfile = {
          provider: 'google',
          providerId: profile.id,
          email: profile.emails?.[0]?.value || '',
          name: profile.displayName,
          username: profile.emails?.[0]?.value.split('@')[0],
          avatar: profile.photos?.[0]?.value,
          accessToken,
          refreshToken,
        };
        return done(null, oauthProfile);
      }
    )
  );
}

// GitHub OAuth Strategy
if (config.oauth.github.clientId && config.oauth.github.clientSecret) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: config.oauth.github.clientId,
        clientSecret: config.oauth.github.clientSecret,
        callbackURL: `${config.app.url}/api/auth/oauth/github/callback`,
        scope: ['user:email'],
      },
      (accessToken: string, refreshToken: string, profile: any, done: any) => {
        const oauthProfile = {
          provider: 'github',
          providerId: profile.id,
          email: profile.emails?.[0]?.value || '',
          name: profile.displayName || profile.username,
          username: profile.username,
          avatar: profile.photos?.[0]?.value,
          accessToken,
          refreshToken,
        };
        return done(null, oauthProfile);
      }
    )
  );
}

// Serialize/Deserialize user for session
passport.serializeUser((user: any, done) => {
  done(null, user);
});

passport.deserializeUser((user: any, done) => {
  done(null, user);
});

export default passport;
```

---

## 🛣️ **3. Updated OAuth Routes**

```typescript
// src/routes/auth.routes.ts (ADD TO EXISTING FILE)
import passport from '../config/oauth';

// ... (keep all existing routes)

// ==================== OAUTH - GOOGLE ====================

/**
 * @route   GET /auth/oauth/google
 * @desc    Initiate Google OAuth flow
 * @access  Public
 */
router.get(
  '/oauth/google',
  passport.authenticate('google', { 
    session: false,
    scope: ['profile', 'email'] 
  })
);

/**
 * @route   GET /auth/oauth/google/callback
 * @desc    Google OAuth callback handler
 * @access  Public
 */
router.get(
  '/oauth/google/callback',
  passport.authenticate('google', { 
    session: false,
    failureRedirect: `${config.app.url}/login?error=oauth_failed` 
  }),
  async (req, res, next) => {
    try {
      const oauthProfile = req.user as any;
      const result = await oauthService.handleOAuthCallback(oauthProfile, req);

      // Redirect to frontend with tokens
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
  }
);

// ==================== OAUTH - GITHUB ====================

/**
 * @route   GET /auth/oauth/github
 * @desc    Initiate GitHub OAuth flow
 * @access  Public
 */
router.get(
  '/oauth/github',
  passport.authenticate('github', { 
    session: false,
    scope: ['user:email'] 
  })
);

/**
 * @route   GET /auth/oauth/github/callback
 * @desc    GitHub OAuth callback handler
 * @access  Public
 */
router.get(
  '/oauth/github/callback',
  passport.authenticate('github', { 
    session: false,
    failureRedirect: `${config.app.url}/login?error=oauth_failed` 
  }),
  async (req, res, next) => {
    try {
      const oauthProfile = req.user as any;
      const result = await oauthService.handleOAuthCallback(oauthProfile, req);

      // Redirect to frontend with tokens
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
  }
);

// ==================== OAUTH - LINK ACCOUNT ====================

/**
 * @route   POST /auth/oauth/:provider/link
 * @desc    Link OAuth account to existing user
 * @access  Private
 */
router.post(
  '/oauth/:provider/link',
  authenticate,
  async (req: AuthRequest, res, next) => {
    try {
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

      const result = await oauthService.linkAccount(req.user!.id, profile, req);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
```

---

## 🔄 **4. Update Main App to Include Passport**

```typescript
// src/index.ts (UPDATE)
import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import session from 'express-session';
import passport from './config/oauth'; // ADD THIS
import { config } from './config/env';
import authRoutes from './routes/auth.routes';
import { errorHandler, notFoundHandler } from './middleware/error-handler';

const app: Application = express();

// ==================== SECURITY MIDDLEWARE ====================
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));

// ==================== CORS ====================
app.use(cors({
  origin: config.server.env === 'production' 
    ? [config.app.url] 
    : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Token', 'X-Device-Fingerprint'],
}));

// ==================== SESSION (for OAuth) ====================
app.use(
  session({
    secret: config.jwt.secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: config.server.env === 'production',
      httpOnly: true,
      maxAge: 10 * 60 * 1000, // 10 minutes (temporary for OAuth flow)
    },
  })
);

// ==================== PASSPORT ====================
app.use(passport.initialize());
app.use(passport.session());

// ==================== BODY PARSERS ====================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ==================== LOGGING ====================
if (config.server.env === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: config.server.env,
      oauthEnabled: {
        google: !!(config.oauth.google.clientId && config.oauth.google.clientSecret),
        github: !!(config.oauth.github.clientId && config.oauth.github.clientSecret),
      },
    },
  });
});

// ==================== API ROUTES ====================
app.use('/api/auth', authRoutes);

// ==================== ERROR HANDLING ====================
app.use(notFoundHandler);
app.use(errorHandler);

// ==================== START SERVER ====================
const startServer = async () => {
  try {
    app.listen(config.server.port, () => {
      console.log('🚀 Server started successfully!');
      console.log(`📍 Environment: ${config.server.env}`);
      console.log(`🌐 Server running on port ${config.server.port}`);
      console.log(`🔗 API URL: http://localhost:${config.server.port}`);
      console.log(`📧 Email from: ${config.email.from}`);
      console.log('🔐 OAuth Providers:');
      console.log(`   Google: ${config.oauth.google.clientId ? '✅ Enabled' : '❌ Disabled'}`);
      console.log(`   GitHub: ${config.oauth.github.clientId ? '✅ Enabled' : '❌ Disabled'}`);
      console.log('✅ All systems operational');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
```

---

## 🌐 **5. Update Environment Variables**

```bash
# .env (UPDATE)

# ==================== SERVER ====================
NODE_ENV=development
PORT=3000

# ==================== DATABASE ====================
DATABASE_URL=postgresql://username:password@localhost:5432/habit_builder

# ==================== REDIS (UPSTASH) ====================
UPSTASH_REDIS_REST_URL=https://your-redis-url.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-redis-token

# ==================== JWT SECRETS ====================
JWT_SECRET=your-super-secret-jwt-key-min-32-characters
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-characters
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# ==================== EMAIL (RESEND) ====================
RESEND_API_KEY=re_your_resend_api_key
RESEND_FROM_EMAIL=noreply@yourdomain.com

# ==================== APP CONFIGURATION ====================
APP_URL=http://localhost:3000
APP_NAME=Habit Builder

# ==================== OAUTH - GOOGLE ====================
# Get credentials: https://console.cloud.google.com/apis/credentials
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

# ==================== OAUTH - GITHUB ====================
# Get credentials: https://github.com/settings/developers
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
```

---

## 📚 **6. COMPREHENSIVE README.md**

```markdown
# 🎯 Habit Builder Authentication API

Complete, production-ready authentication system with email/password, OAuth (Google, GitHub), magic links, and comprehensive security features.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-blue.svg)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## 🚀 Features

### Authentication Methods
- ✅ **Email & Password** - Traditional authentication with bcrypt hashing
- ✅ **Google OAuth 2.0** - Sign in with Google
- ✅ **GitHub OAuth** - Sign in with GitHub
- ✅ **Magic Links** - Passwordless email authentication
- ✅ **Email Verification** - Confirm email addresses
- ✅ **Password Reset** - Secure password recovery flow

### Security Features
- 🔒 **JWT Tokens** - Access & refresh token system
- 🛡️ **Rate Limiting** - Redis-based with Upstash
- 📝 **Security Logging** - Comprehensive audit trail
- 🔐 **Session Management** - Multi-device session control
- 🚫 **Token Blacklisting** - Revoke compromised tokens
- 🔑 **Strong Password Validation** - Enforced password policies

### Infrastructure
- 🗄️ **PostgreSQL** - Primary database with Drizzle ORM
- ⚡ **Redis (Upstash)** - Rate limiting & caching
- 📧 **Resend** - Transactional email delivery
- 🎨 **TypeScript** - Type-safe development
- ✨ **Zod** - Runtime validation

---

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Database Setup](#database-setup)
- [OAuth Setup](#oauth-setup)
- [Running the Server](#running-the-server)
- [API Documentation](#api-documentation)
- [Frontend Integration](#frontend-integration)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security Best Practices](#security-best-practices)

---

## 🔧 Prerequisites

- **Node.js** >= 18.0.0
- **PostgreSQL** >= 14.0
- **npm** or **yarn**
- **Upstash Redis** account ([Get free tier](https://upstash.com/))
- **Resend** account ([Get free tier](https://resend.com/))
- **Google Cloud** account (for Google OAuth)
- **GitHub** account (for GitHub OAuth)

---

## 📦 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/habit-builder-auth.git
cd habit-builder-auth
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

```bash
cp .env.example .env
```

Edit `.env` with your configuration (see [Configuration](#configuration) section).

---

## ⚙️ Configuration

### Environment Variables

```bash
# Server Configuration
NODE_ENV=development              # development | production
PORT=3000                         # Server port

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/habit_builder

# Redis (Upstash)
UPSTASH_REDIS_REST_URL=https://your-redis-url.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token-here

# JWT Secrets (generate with: openssl rand -base64 32)
JWT_SECRET=your-jwt-secret-min-32-chars
JWT_REFRESH_SECRET=your-refresh-secret-min-32-chars
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Email (Resend)
RESEND_API_KEY=re_your_api_key
RESEND_FROM_EMAIL=noreply@yourdomain.com

# Application
APP_URL=http://localhost:3000     # Your frontend URL
APP_NAME=Habit Builder

# Google OAuth
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret

# GitHub OAuth
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
```

---

## 🗄️ Database Setup

### 1. Create PostgreSQL Database

```bash
createdb habit_builder
```

### 2. Run Migrations

```bash
# Generate migration files
npm run db:generate

# Apply migrations
npm run db:push

# Alternative: Run custom migration
npm run db:migrate
```

### 3. Verify Setup

```bash
# Open Drizzle Studio (Database GUI)
npm run db:studio
```

Visit `https://local.drizzle.studio` to view your database.

---

## 🔐 OAuth Setup

### Google OAuth Configuration

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable **Google+ API**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Configure consent screen
6. Add authorized redirect URI:
   ```
   http://localhost:3000/api/auth/oauth/google/callback
   ```
7. Copy **Client ID** and **Client Secret** to `.env`

### GitHub OAuth Configuration

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click **New OAuth App**
3. Fill in details:
   - **Application name**: Habit Builder
   - **Homepage URL**: `http://localhost:3000`
   - **Authorization callback URL**: `http://localhost:3000/api/auth/oauth/github/callback`
4. Copy **Client ID** and **Client Secret** to `.env`

### Production OAuth URLs

For production, update redirect URIs to your production domain:
```
https://yourdomain.com/api/auth/oauth/google/callback
https://yourdomain.com/api/auth/oauth/github/callback
```

---

## 🚀 Running the Server

### Development Mode

```bash
npm run dev
```

Server starts at `http://localhost:3000`

### Production Mode

```bash
npm run build
npm start
```

### Health Check

```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "environment": "development",
    "oauthEnabled": {
      "google": true,
      "github": true
    }
  }
}
```

---

## 📖 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Response Format

**Success Response:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": { ... }
  }
}
```

---

## 🔑 Authentication Endpoints

### 1. Register User

**POST** `/auth/register`

Register a new user with email and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "username": "john_doe",
  "displayName": "John Doe"
}
```

**Password Requirements:**
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- At least 1 special character

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid-here",
      "email": "user@example.com",
      "username": "john_doe",
      "displayName": "John Doe",
      "emailVerified": null
    },
    "message": "Registration successful. Please check your email to verify your account."
  }
}
```

**Rate Limit:** 3 requests per hour per IP

---

### 2. Login

**POST** `/auth/login`

Login with email and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "username": "john_doe",
      "displayName": "John Doe",
      "avatar": null,
      "role": "user",
      "emailVerified": "2024-01-15T10:00:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "sessionToken": "random-session-token-here"
    }
  }
}
```

**Rate Limit:** 5 attempts per 15 minutes, 30-minute lockout after

**Error Codes:**
- `AUTHENTICATION_ERROR` - Invalid credentials
- `RATE_LIMIT_EXCEEDED` - Too many attempts

---

### 3. Logout

**POST** `/auth/logout`

Logout and invalidate session.

**Headers:**
```
Authorization: Bearer <access_token>
X-Session-Token: <session_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully"
  }
}
```

---

### 4. Logout All Devices

**POST** `/auth/logout-all`

Invalidate all sessions across all devices.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Logged out from all devices"
  }
}
```

---

### 5. Refresh Access Token

**POST** `/auth/refresh`

Get a new access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### 6. Get Current User

**GET** `/auth/me`

Get authenticated user's profile.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "username": "john_doe",
    "displayName": "John Doe",
    "bio": null,
    "avatar": null,
    "coverImage": null,
    "role": "user",
    "emailVerified": "2024-01-15T10:00:00.000Z",
    "totalPoints": 0,
    "level": 1,
    "currentStreak": 0,
    "longestStreak": 0,
    "createdAt": "2024-01-15T10:00:00.000Z"
  }
}
```

---

## 📧 Email Verification

### 7. Send Verification Email

**POST** `/auth/verify-email`

Resend email verification link.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Verification email sent"
  }
}
```

**Rate Limit:** 5 requests per hour

---

### 8. Verify Email

**POST** `/auth/verify-email/confirm`

Confirm email with verification token.

**Request Body:**
```json
{
  "token": "verification-token-from-email"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Email verified successfully",
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "emailVerified": "2024-01-15T10:30:00.000Z"
    }
  }
}
```

**Token Expiry:** 24 hours

---

## 🔑 Password Management

### 9. Request Password Reset

**POST** `/auth/forgot-password`

Request password reset email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "If an account exists with that email, a password reset link has been sent"
  }
}
```

**Rate Limit:** 3 requests per hour per IP
**Token Expiry:** 1 hour

---

### 10. Reset Password

**POST** `/auth/reset-password`

Reset password using token from email.

**Request Body:**
```json
{
  "token": "reset-token-from-email",
  "password": "NewSecurePass123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Password reset successfully. Please log in with your new password."
  }
}
```

**Note:** All existing sessions are invalidated after password reset.

---

### 11. Change Password

**POST** `/auth/change-password`

Change password for authenticated user.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "currentPassword": "OldPass123!",
  "newPassword": "NewPass123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Password changed successfully"
  }
}
```

---

## ✨ Magic Link Authentication

### 12. Request Magic Link

**POST** `/auth/magic-link`

Request passwordless login via email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "If an account exists with that email, a magic link has been sent"
  }
}
```

**Rate Limit:** 3 requests per hour per IP
**Token Expiry:** 15 minutes

---

### 13. Verify Magic Link

**GET** `/auth/magic-link/verify?token=<token>`

Authenticate using magic link token.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": { ... },
    "tokens": {
      "accessToken": "...",
      "refreshToken": "...",
      "sessionToken": "..."
    }
  }
}
```

---

## 🔗 OAuth Authentication

### 14. Google OAuth Login

**GET** `/auth/oauth/google`

Initiates Google OAuth flow. User will be redirected to Google's consent screen.

**Flow:**
1. Frontend redirects user to this endpoint
2. User authenticates with Google
3. Google redirects to callback URL
4. Backend creates/updates user and redirects to frontend with tokens

**Callback URL:**
```
http://localhost:3000/api/auth/oauth/google/callback
```

**Frontend Callback:**
```
http://localhost:3000/auth/callback?accessToken=...&refreshToken=...&sessionToken=...&isNewUser=true
```

---

### 15. GitHub OAuth Login

**GET** `/auth/oauth/github`

Initiates GitHub OAuth flow.

**Flow:**
1. Frontend redirects user to this endpoint
2. User authenticates with GitHub
3. GitHub redirects to callback URL
4. Backend creates/updates user and redirects to frontend with tokens

**Callback URL:**
```
http://localhost:3000/api/auth/oauth/github/callback
```

**Frontend Callback:**
```
http://localhost:3000/auth/callback?accessToken=...&refreshToken=...&sessionToken=...&isNewUser=true
```

---

### 16. Get Linked OAuth Accounts

**GET** `/auth/accounts`

Get list of OAuth providers linked to account.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "provider": "google",
      "linkedAt": "2024-01-15T10:00:00.000Z",
      "isPrimary": false
    },
    {
      "provider": "github",
      "linkedAt": "2024-01-15T11:00:00.000Z",
      "isPrimary": false
    }
  ]
}
```

---

### 17. Unlink OAuth Account

**DELETE** `/auth/accounts/:provider`

Unlink OAuth provider from account.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Parameters:**
- `provider` - `google` or `github`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "google account unlinked successfully"
  }
}
```

**Note:** Cannot unlink if it's the only authentication method and no password is set.

---

## 🔐 Session Management

### 18. Get Active Sessions

**GET** `/auth/sessions`

List all active sessions.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "session-id-1",
      "createdAt": "2024-01-15T10:00:00.000Z",
      "expires": "2024-02-15T10:00:00.000Z",
      "isCurrentSession": false
    },
    {
      "id": "session-id-2",
      "createdAt": "2024-01-14T15:00:00.000Z",
      "expires": "2024-02-14T15:00:00.000Z",
      "isCurrentSession": true
    }
  ]
}
```

---

### 19. Revoke Session

**DELETE** `/auth/sessions/:id`

Revoke a specific session.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Parameters:**
- `id` - Session ID to revoke
- **Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Session revoked successfully"
  }
}
```

---

## 🎨 Frontend Integration Guide

### React/Next.js Example

#### 1. Create Auth Context

```typescript
// contexts/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:3000/api';

interface AuthContextType {
  user: any;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (data: any) => Promise<void>;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Setup axios interceptor
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/auth/me`);
      setUser(data.data);
    } catch (error) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const { data } = await axios.post(`${API_URL}/auth/login`, { email, password });
    
    localStorage.setItem('accessToken', data.data.tokens.accessToken);
    localStorage.setItem('refreshToken', data.data.tokens.refreshToken);
    localStorage.setItem('sessionToken', data.data.tokens.sessionToken);
    
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.data.tokens.accessToken}`;
    setUser(data.data.user);
  };

  const register = async (registerData: any) => {
    await axios.post(`${API_URL}/auth/register`, registerData);
  };

  const logout = async () => {
    const sessionToken = localStorage.getItem('sessionToken');
    
    await axios.post(
      `${API_URL}/auth/logout`,
      {},
      { headers: { 'X-Session-Token': sessionToken } }
    );
    
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('sessionToken');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, register, isAuthenticated: !!user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
```

#### 2. Login Component

```typescript
// components/Login.tsx
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      // Redirect to dashboard
    } catch (error: any) {
      alert(error.response?.data?.error?.message || 'Login failed');
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = 'http://localhost:3000/api/auth/oauth/google';
  };

  const handleGitHubLogin = () => {
    window.location.href = 'http://localhost:3000/api/auth/oauth/github';
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        required
      />
      <button type="submit">Login</button>
      
      <div className="oauth-buttons">
        <button type="button" onClick={handleGoogleLogin}>
          Sign in with Google
        </button>
        <button type="button" onClick={handleGitHubLogin}>
          Sign in with GitHub
        </button>
      </div>
    </form>
  );
};
```

#### 3. OAuth Callback Handler

```typescript
// pages/auth/callback.tsx
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';

export default function OAuthCallback() {
  const router = useRouter();
  const { accessToken, refreshToken, sessionToken, isNewUser } = router.query;

  useEffect(() => {
    if (accessToken) {
      localStorage.setItem('accessToken', accessToken as string);
      localStorage.setItem('refreshToken', refreshToken as string);
      localStorage.setItem('sessionToken', sessionToken as string);
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
      
      // Redirect based on user status
      if (isNewUser === 'true') {
        router.push('/onboarding');
      } else {
        router.push('/dashboard');
      }
    }
  }, [accessToken, refreshToken, sessionToken, isNewUser, router]);

  return <div>Processing authentication...</div>;
}
```

#### 4. Axios Interceptor for Token Refresh

```typescript
// utils/axios.ts
import axios from 'axios';

const API_URL = 'http://localhost:3000/api';

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const { data } = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken,
        });

        localStorage.setItem('accessToken', data.data.accessToken);
        axios.defaults.headers.common['Authorization'] = `Bearer ${data.data.accessToken}`;
        
        return axios(originalRequest);
      } catch (refreshError) {
        localStorage.clear();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default axios;
```

---

## 🧪 Testing

### Run Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test:watch

# Run tests with coverage
npm test -- --coverage
```

### Test Example

```typescript
// src/__tests__/auth/login.test.ts
describe('POST /auth/login', () => {
  it('should login successfully with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'SecurePass123!',
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('tokens');
    expect(response.body.data.tokens).toHaveProperty('accessToken');
  });
});
```

---

## 🚢 Deployment

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong JWT secrets (32+ characters)
- [ ] Enable HTTPS
- [ ] Configure CORS for production domains
- [ ] Set up PostgreSQL with SSL
- [ ] Use production Redis instance
- [ ] Configure production OAuth redirect URLs
- [ ] Set up monitoring (e.g., Sentry)
- [ ] Enable rate limiting
- [ ] Review security headers (helmet.js)
- [ ] Set up automated backups

### Deploy to Railway

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Initialize project
railway init

# Add environment variables
railway variables set DATABASE_URL=<your-db-url>
railway variables set JWT_SECRET=<your-secret>
# ... add all other variables

# Deploy
railway up
```

### Deploy to Vercel (Serverless)

Note: You'll need to adjust for serverless architecture.

```bash
vercel deploy
```

---

## 🔒 Security Best Practices

### Implemented Security Features

1. **Password Security**
   - Bcrypt hashing with cost factor 12
   - Strong password requirements enforced
   - Password history (prevents reuse)

2. **Token Security**
   - JWT with HMAC-SHA256
   - Short-lived access tokens (7 days)
   - Longer refresh tokens (30 days)
   - Token blacklisting on logout

3. **Rate Limiting**
   - IP-based rate limiting
   - Different limits for different endpoints
   - Automatic lockout after threshold

4. **Input Validation**
   - Zod schema validation
   - SQL injection prevention (Drizzle ORM)
   - XSS protection

5. **Security Headers**
   - Helmet.js for security headers
   - CORS properly configured
   - CSP headers

6. **Audit Logging**
   - All auth events logged
   - IP address tracking
   - User agent tracking
   - Failed login attempts logged

### Recommended Additional Measures

1. Enable 2FA (TOTP)
2. Add device fingerprinting
3. Implement IP whitelisting for admin
4. Set up security monitoring alerts
5. Regular security audits
6. Penetration testing

---

## 📊 Error Codes Reference

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid request data |
| `AUTHENTICATION_ERROR` | 401 | Invalid credentials or token |
| `NOT_FOUND` | 404 | Resource not found |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Server error |

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 💬 Support

For issues, questions, or contributions:
- **Email**: support@yourdomain.com
- **GitHub Issues**: [Create an issue](https://github.com/yourusername/habit-builder-auth/issues)
- **Discord**: [Join our community](https://discord.gg/yourserver)

---

## 🙏 Acknowledgments

- [Drizzle ORM](https://orm.drizzle.team/)
- [Upstash Redis](https://upstash.com/)
- [Resend](https://resend.com/)
- [Passport.js](http://www.passportjs.org/)

---

**Built with ❤️ by Your Team**
```

---

## 🎉 **COMPLETE! You now have:**

✅ **Full OAuth Integration** (Google + GitHub)  
✅ **Passport.js Configuration**  
✅ **OAuth Callback Handlers**  
✅ **Account Linking/Unlinking**  
✅ **Comprehensive README**  
✅ **Frontend Integration Examples**  
✅ **Complete API Documentation**  
✅ **Security Best Practices**  
✅ **Deployment Guide**  
✅ **Testing Examples**

The README is production-ready and includes everything a frontend developer needs to integrate with your authentication API! 🚀
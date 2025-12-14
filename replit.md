# Habit Builder Authentication API

## Overview
Complete, production-ready authentication system for the Habit Builder application. Built with TypeScript, Express.js, PostgreSQL (via Drizzle ORM), and comprehensive security features.

## Current State
- **Status**: Fully operational
- **Server**: Running on port 5000
- **Database**: PostgreSQL (Neon-backed via Replit)

## Project Architecture

```
├── config/           # Configuration files
│   ├── database.ts   # Database connection (Drizzle + postgres.js)
│   ├── env.ts        # Environment configuration
│   ├── oauth.ts      # Passport.js OAuth strategies (Google, GitHub)
│   └── redis.ts      # Upstash Redis configuration
├── db/               # Database layer
│   ├── schema.ts     # Drizzle schema definitions
│   └── queries/      # Database query functions
├── middleware/       # Express middleware
│   ├── authenticate.ts  # Session-based authentication
│   ├── error-handler.ts # Global error handling
│   ├── rate-limit.ts    # Rate limiting middleware
│   └── validate.ts      # Zod validation middleware
├── routes/           # API routes
│   └── auth.routes.ts   # All auth endpoints
├── services/         # Business logic
│   ├── auth/         # Authentication services
│   ├── email.service.ts    # Resend email integration
│   ├── rate-limit.service.ts
│   └── security.service.ts  # Security logging
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
│   ├── errors.ts     # Custom error classes
│   ├── jwt.ts        # JWT utilities
│   ├── password.ts   # Password hashing
│   └── validation.ts # Zod schemas
└── index.ts          # Application entry point
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Email/password login
- `POST /api/auth/logout` - Logout (requires auth)
- `POST /api/auth/logout-all` - Logout all sessions
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user

### Email Verification
- `POST /api/auth/verify-email` - Send verification email
- `POST /api/auth/verify-email/confirm` - Verify with token

### Password Management
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset with token
- `POST /api/auth/change-password` - Change password (auth required)

### Magic Links
- `POST /api/auth/magic-link` - Request magic link
- `GET /api/auth/magic-link/verify` - Verify magic link

### Sessions
- `GET /api/auth/sessions` - Get active sessions
- `DELETE /api/auth/sessions/:id` - Revoke session

### OAuth
- `GET /api/auth/oauth/google` - Google OAuth
- `GET /api/auth/oauth/github` - GitHub OAuth
- `GET /api/auth/accounts` - Get linked accounts
- `DELETE /api/auth/accounts/:provider` - Unlink account
- `POST /api/auth/oauth/:provider/link` - Link OAuth account

## Required Environment Variables

### Database
- `DATABASE_URL` - PostgreSQL connection string

### JWT
- `JWT_SECRET` - Access token signing key
- `JWT_REFRESH_SECRET` - Refresh token signing key
- `JWT_EXPIRES_IN` - Access token expiry (e.g., "15m")
- `JWT_REFRESH_EXPIRES_IN` - Refresh token expiry (e.g., "7d")

### Email (Resend)
- `RESEND_API_KEY` - Resend API key
- `RESEND_FROM_EMAIL` - Sender email address

### OAuth (Optional)
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` - Google OAuth secret
- `GITHUB_CLIENT_ID` - GitHub OAuth client ID
- `GITHUB_CLIENT_SECRET` - GitHub OAuth secret

### Rate Limiting (Upstash Redis)
- `UPSTASH_REDIS_REST_URL` - Upstash Redis URL
- `UPSTASH_REDIS_REST_TOKEN` - Upstash Redis token

### Application
- `APP_URL` - Frontend application URL
- `APP_NAME` - Application name

## Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Run production build
- `npx drizzle-kit push` - Push schema to database

## Recent Changes
- Fixed TypeScript configuration and all type errors
- Consolidated database configuration (removed duplicate db instances)
- Updated Express type declarations
- Configured production-ready workflow

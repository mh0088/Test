import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  varchar,
  pgEnum,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const userRoleEnum = pgEnum("user_role", ["user", "admin", "moderator"]);
export const accountStatusEnum = pgEnum("account_status", [
  "active",
  "suspended",
  "deleted",
]);
export const authMethodEnum = pgEnum("auth_method", ["email", "oauth"]);
export const linkingStatusEnum = pgEnum("linking_status", [
  "active",
  "revoked",
]);
export const privacyLevelEnum = pgEnum("privacy_level", [
  "public",
  "friends",
  "private",
]);
export const tokenTypeEnum = pgEnum("token_type", [
  "email_verification",
  "password_reset",
  "email_change",
  "magic_link",
]);
export const securityEventTypeEnum = pgEnum("security_event_type", [
  "login_success",
  "login_failed",
  "logout",
  "password_changed",
  "password_reset_requested",
  "password_reset_completed",
  "email_verified",
  "email_changed",
  "account_linked",
  "account_unlinked",
  "session_invalidated",
  "suspicious_activity",
  "account_locked",
  "account_unlocked",
]);

export const users = pgTable(
  "users",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),

    email: text("email").notNull(),
    emailVerified: timestamp("email_verified"),
    passwordHash: text("password_hash"),

    primaryAuthMethod: authMethodEnum("primary_auth_method")
      .notNull()
      .default("email"),
    hasPassword: boolean("has_password").notNull().default(false),

    username: varchar("username", { length: 30 }).notNull(),
    displayName: text("display_name").notNull(),
    bio: text("bio"),
    avatar: text("avatar"),
    coverImage: text("cover_image"),
    timezone: text("timezone").notNull().default("UTC"),

    role: userRoleEnum("role").notNull().default("user"),
    status: accountStatusEnum("status").notNull().default("active"),

    profileVisibility: privacyLevelEnum("profile_visibility")
      .notNull()
      .default("public"),
    statsVisibility: privacyLevelEnum("stats_visibility")
      .notNull()
      .default("public"),

    totalPoints: integer("total_points").notNull().default(0),
    level: integer("level").notNull().default(1),
    currentStreak: integer("current_streak").notNull().default(0),
    longestStreak: integer("longest_streak").notNull().default(0),

    totalHabitsCreated: integer("total_habits_created").notNull().default(0),
    totalChallengesJoined: integer("total_challenges_joined")
      .notNull()
      .default(0),
    totalChallengesCompleted: integer("total_challenges_completed")
      .notNull()
      .default(0),

    lastActiveAt: timestamp("last_active_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => ({
    emailUniqueIdx: unique().on(table.email),
    usernameUniqueIdx: unique().on(table.username),
    statusIdx: index("users_status_idx").on(table.status),
    lastActiveIdx: index("users_last_active_idx").on(table.lastActiveAt),
  }),
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),

    refreshToken: text("refresh_token"),
    accessToken: text("access_token"),
    expiresAt: integer("expires_at"),

    linkingStatus: linkingStatusEnum("linking_status")
      .notNull()
      .default("active"),
    isPrimary: boolean("is_primary").notNull().default(false),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    uniqueProviderAccount: unique().on(table.provider, table.providerAccountId),
    userIdIdx: index("accounts_user_id_idx").on(table.userId),
  }),
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionToken: text("session_token").notNull().unique(),
    expires: timestamp("expires").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("sessions_user_id_idx").on(table.userId),
    expiresIdx: index("sessions_expires_idx").on(table.expires),
    tokenIdx: index("sessions_token_idx").on(table.sessionToken),
  }),
);

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),

    token: text("token").notNull().unique(),
    type: tokenTypeEnum("type").notNull(),
    email: text("email"),

    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),

    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    tokenIdx: index("verification_tokens_token_idx").on(table.token),
    userIdIdx: index("verification_tokens_user_id_idx").on(table.userId),
    expiresIdx: index("verification_tokens_expires_idx").on(table.expiresAt),
  }),
);

export const securityLogs = pgTable(
  "security_logs",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    eventType: securityEventTypeEnum("event_type").notNull(),
    description: text("description"),

    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    deviceFingerprint: text("device_fingerprint"),

    metadata: text("metadata"),

    success: boolean("success").notNull().default(true),
    errorMessage: text("error_message"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("security_logs_user_id_idx").on(
      table.userId,
      table.createdAt,
    ),
    eventTypeIdx: index("security_logs_event_type_idx").on(
      table.eventType,
      table.createdAt,
    ),
    ipIdx: index("security_logs_ip_idx").on(table.ipAddress, table.createdAt),
  }),
);

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  verificationTokens: many(verificationTokens),
  securityLogs: many(securityLogs),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type Account = typeof accounts.$inferSelect;
export type VerificationToken = typeof verificationTokens.$inferSelect;
export type SecurityLog = typeof securityLogs.$inferSelect;

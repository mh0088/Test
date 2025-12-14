import {
	pgTable,
	index,
	unique,
	text,
	timestamp,
	boolean,
	varchar,
	integer,
	foreignKey,
	pgEnum,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const accountStatus = pgEnum("account_status", [
	"active",
	"suspended",
	"deleted",
]);
export const authMethod = pgEnum("auth_method", ["email", "oauth"]);
export const linkingStatus = pgEnum("linking_status", ["active", "revoked"]);
export const privacyLevel = pgEnum("privacy_level", [
	"public",
	"friends",
	"private",
]);
export const securityEventType = pgEnum("security_event_type", [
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
export const tokenType = pgEnum("token_type", [
	"email_verification",
	"password_reset",
	"email_change",
	"magic_link",
]);
export const userRole = pgEnum("user_role", ["user", "admin", "moderator"]);

export const users = pgTable(
	"users",
	{
		id: text().primaryKey().notNull(),
		email: text().notNull(),
		emailVerified: timestamp("email_verified", { mode: "string" }),
		passwordHash: text("password_hash"),
		primaryAuthMethod: authMethod("primary_auth_method")
			.default("email")
			.notNull(),
		hasPassword: boolean("has_password").default(false).notNull(),
		username: varchar({ length: 30 }).notNull(),
		displayName: text("display_name").notNull(),
		bio: text(),
		avatar: text(),
		coverImage: text("cover_image"),
		timezone: text().default("UTC").notNull(),
		role: userRole().default("user").notNull(),
		status: accountStatus().default("active").notNull(),
		profileVisibility: privacyLevel("profile_visibility")
			.default("public")
			.notNull(),
		statsVisibility: privacyLevel("stats_visibility")
			.default("public")
			.notNull(),
		totalPoints: integer("total_points").default(0).notNull(),
		level: integer().default(1).notNull(),
		currentStreak: integer("current_streak").default(0).notNull(),
		longestStreak: integer("longest_streak").default(0).notNull(),
		totalHabitsCreated: integer("total_habits_created").default(0).notNull(),
		totalChallengesJoined: integer("total_challenges_joined")
			.default(0)
			.notNull(),
		totalChallengesCompleted: integer("total_challenges_completed")
			.default(0)
			.notNull(),
		lastActiveAt: timestamp("last_active_at", { mode: "string" }),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", { mode: "string" })
			.defaultNow()
			.notNull(),
		deletedAt: timestamp("deleted_at", { mode: "string" }),
	},
	(table) => [
		index("users_last_active_idx").using(
			"btree",
			table.lastActiveAt.asc().nullsLast().op("timestamp_ops"),
		),
		index("users_status_idx").using(
			"btree",
			table.status.asc().nullsLast().op("enum_ops"),
		),
		unique("users_email_unique").on(table.email),
		unique("users_username_unique").on(table.username),
	],
);

export const accounts = pgTable(
	"accounts",
	{
		id: text().primaryKey().notNull(),
		userId: text("user_id").notNull(),
		type: text().notNull(),
		provider: text().notNull(),
		providerAccountId: text("provider_account_id").notNull(),
		refreshToken: text("refresh_token"),
		accessToken: text("access_token"),
		expiresAt: integer("expires_at"),
		linkingStatus: linkingStatus("linking_status").default("active").notNull(),
		isPrimary: boolean("is_primary").default(false).notNull(),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("accounts_user_id_idx").using(
			"btree",
			table.userId.asc().nullsLast().op("text_ops"),
		),
		foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "accounts_user_id_users_id_fk",
		}).onDelete("cascade"),
		unique("accounts_provider_provider_account_id_unique").on(
			table.provider,
			table.providerAccountId,
		),
	],
);

export const securityLogs = pgTable(
	"security_logs",
	{
		id: text().primaryKey().notNull(),
		userId: text("user_id"),
		eventType: securityEventType("event_type").notNull(),
		description: text(),
		ipAddress: text("ip_address"),
		userAgent: text("user_agent"),
		deviceFingerprint: text("device_fingerprint"),
		metadata: text(),
		success: boolean().default(true).notNull(),
		errorMessage: text("error_message"),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("security_logs_event_type_idx").using(
			"btree",
			table.eventType.asc().nullsLast().op("enum_ops"),
			table.createdAt.asc().nullsLast().op("enum_ops"),
		),
		index("security_logs_ip_idx").using(
			"btree",
			table.ipAddress.asc().nullsLast().op("timestamp_ops"),
			table.createdAt.asc().nullsLast().op("timestamp_ops"),
		),
		index("security_logs_user_id_idx").using(
			"btree",
			table.userId.asc().nullsLast().op("timestamp_ops"),
			table.createdAt.asc().nullsLast().op("text_ops"),
		),
		foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "security_logs_user_id_users_id_fk",
		}).onDelete("set null"),
	],
);

export const sessions = pgTable(
	"sessions",
	{
		id: text().primaryKey().notNull(),
		userId: text("user_id").notNull(),
		sessionToken: text("session_token").notNull(),
		expires: timestamp({ mode: "string" }).notNull(),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("sessions_expires_idx").using(
			"btree",
			table.expires.asc().nullsLast().op("timestamp_ops"),
		),
		index("sessions_token_idx").using(
			"btree",
			table.sessionToken.asc().nullsLast().op("text_ops"),
		),
		index("sessions_user_id_idx").using(
			"btree",
			table.userId.asc().nullsLast().op("text_ops"),
		),
		foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "sessions_user_id_users_id_fk",
		}).onDelete("cascade"),
		unique("sessions_session_token_unique").on(table.sessionToken),
	],
);

export const verificationTokens = pgTable(
	"verification_tokens",
	{
		id: text().primaryKey().notNull(),
		userId: text("user_id"),
		token: text().notNull(),
		type: tokenType().notNull(),
		email: text(),
		expiresAt: timestamp("expires_at", { mode: "string" }).notNull(),
		usedAt: timestamp("used_at", { mode: "string" }),
		ipAddress: text("ip_address"),
		userAgent: text("user_agent"),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("verification_tokens_expires_idx").using(
			"btree",
			table.expiresAt.asc().nullsLast().op("timestamp_ops"),
		),
		index("verification_tokens_token_idx").using(
			"btree",
			table.token.asc().nullsLast().op("text_ops"),
		),
		index("verification_tokens_user_id_idx").using(
			"btree",
			table.userId.asc().nullsLast().op("text_ops"),
		),
		foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "verification_tokens_user_id_users_id_fk",
		}).onDelete("cascade"),
		unique("verification_tokens_token_unique").on(table.token),
	],
);

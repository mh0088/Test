import { relations } from "drizzle-orm/relations";
import { users, accounts, securityLogs, sessions, verificationTokens } from "./schema";

export const accountsRelations = relations(accounts, ({one}) => ({
	user: one(users, {
		fields: [accounts.userId],
		references: [users.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	accounts: many(accounts),
	securityLogs: many(securityLogs),
	sessions: many(sessions),
	verificationTokens: many(verificationTokens),
}));

export const securityLogsRelations = relations(securityLogs, ({one}) => ({
	user: one(users, {
		fields: [securityLogs.userId],
		references: [users.id]
	}),
}));

export const sessionsRelations = relations(sessions, ({one}) => ({
	user: one(users, {
		fields: [sessions.userId],
		references: [users.id]
	}),
}));

export const verificationTokensRelations = relations(verificationTokens, ({one}) => ({
	user: one(users, {
		fields: [verificationTokens.userId],
		references: [users.id]
	}),
}));
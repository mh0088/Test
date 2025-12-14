// src/utils/validation.ts
import { z } from "zod";

export const authSchemas = {
  register: z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    username: z
      .string()
      .min(3, "Username must be at least 3 characters")
      .max(30, "Username must not exceed 30 characters")
      .regex(
        /^[a-zA-Z0-9_]+$/,
        "Username can only contain letters, numbers, and underscores",
      ),
    displayName: z.string().min(1, "Display name is required"),
  }),

  login: z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
  }),

  verifyEmail: z.object({
    token: z.string().min(1, "Token is required"),
  }),

  forgotPassword: z.object({
    email: z.string().email("Invalid email address"),
  }),

  resetPassword: z.object({
    token: z.string().min(1, "Token is required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
  }),

  changePassword: z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters"),
  }),

  magicLink: z.object({
    email: z.string().email("Invalid email address"),
  }),
};

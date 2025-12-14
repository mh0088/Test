// src/services/email.service.ts
import { Resend } from "resend";
import { config } from "../config/env";

const resend = new Resend(config.email.apiKey);

export interface EmailTemplate {
  to: string;
  subject: string;
  html: string;
}

export const emailService = {
  sendVerificationEmail: async (
    email: string,
    token: string,
    username: string,
  ) => {
    const verificationUrl = `${config.app.url}/auth/verify-email?token=${token}`;

    await resend.emails.send({
      from: config.email.from,
      to: email,
      subject: `Verify your ${config.app.name} account`,
      html: `
            <!DOCTYPE html>
            <html>
              <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              </head>
              <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                  <h1 style="color: white; margin: 0;">Welcome to ${config.app.name}!</h1>
                </div>

                <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                  <p style="font-size: 16px;">Hi ${username},</p>
                  <p style="font-size: 16px;">Thanks for signing up! Please verify your email address to get started.</p>

                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${verificationUrl}" 
                       style="background: #667eea; color: white; padding: 14px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                      Verify Email Address
                    </a>
                  </div>

                  <p style="font-size: 14px; color: #666;">Or copy and paste this link into your browser:</p>
                  <p style="font-size: 12px; color: #999; word-break: break-all;">${verificationUrl}</p>

                  <p style="font-size: 14px; color: #666; margin-top: 30px;">This link will expire in 24 hours.</p>

                  <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;" />

                  <p style="font-size: 12px; color: #999;">
                    If you didn't create an account with ${config.app.name}, you can safely ignore this email.
                  </p>
                </div>
              </body>
            </html>
          `,
    });
  },

  sendPasswordResetEmail: async (
    email: string,
    token: string,
    username: string,
  ) => {
    const resetUrl = `${config.app.url}/auth/reset-password?token=${token}`;

    await resend.emails.send({
      from: config.email.from,
      to: email,
      subject: `Reset your ${config.app.name} password`,
      html: `
            <!DOCTYPE html>
            <html>
              <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              </head>
              <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                  <h1 style="color: white; margin: 0;">Password Reset Request</h1>
                </div>

                <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                  <p style="font-size: 16px;">Hi ${username},</p>
                  <p style="font-size: 16px;">We received a request to reset your password. Click the button below to create a new password:</p>

                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${resetUrl}" 
                       style="background: #667eea; color: white; padding: 14px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                      Reset Password
                    </a>
                  </div>

                  <p style="font-size: 14px; color: #666;">Or copy and paste this link into your browser:</p>
                  <p style="font-size: 12px; color: #999; word-break: break-all;">${resetUrl}</p>

                  <p style="font-size: 14px; color: #666; margin-top: 30px;">This link will expire in 1 hour.</p>

                  <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;" />

                  <p style="font-size: 12px; color: #999;">
                    If you didn't request a password reset, you can safely ignore this email.
                  </p>
                </div>
              </body>
            </html>
          `,
    });
  },

  sendMagicLinkEmail: async (email: string, token: string) => {
    const magicLinkUrl = `${config.app.url}/auth/magic-link/verify?token=${token}`;

    await resend.emails.send({
      from: config.email.from,
      to: email,
      subject: `Your ${config.app.name} magic link`,
      html: `
            <!DOCTYPE html>
            <html>
              <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              </head>
              <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                  <h1 style="color: white; margin: 0;">Your Magic Link</h1>
                </div>

                <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                  <p style="font-size: 16px;">Click the button below to sign in to your ${config.app.name} account:</p>

                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${magicLinkUrl}" 
                       style="background: #667eea; color: white; padding: 14px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                      Sign In
                    </a>
                  </div>

                  <p style="font-size: 14px; color: #666;">Or copy and paste this link into your browser:</p>
                  <p style="font-size: 12px; color: #999; word-break: break-all;">${magicLinkUrl}</p>

                  <p style="font-size: 14px; color: #666; margin-top: 30px;">This link will expire in 15 minutes.</p>

                  <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;" />

                  <p style="font-size: 12px; color: #999;">
                    If you didn't request this magic link, you can safely ignore this email.
                  </p>
                </div>
              </body>
            </html>
          `,
    });
  },

  sendPasswordChangedEmail: async (email: string, username: string) => {
    await resend.emails.send({
      from: config.email.from,
      to: email,
      subject: `Your ${config.app.name} password was changed`,
      html: `
            <!DOCTYPE html>
            <html>
              <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              </head>
              <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                  <h1 style="color: white; margin: 0;">Password Changed</h1>
                </div>

                <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                  <p style="font-size: 16px;">Hi ${username},</p>
                  <p style="font-size: 16px;">Your password was successfully changed.</p>
                  <p style="font-size: 14px; color: #666; margin-top: 30px;">
                    If you didn't make this change, please contact our support team immediately.
                  </p>
                </div>
              </body>
            </html>
          `,
    });
  },
};

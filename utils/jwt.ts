import jwt from "jsonwebtoken";
import { config } from "../config/env";
import { AuthenticationError } from "./errors";

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  type: "access" | "refresh";
}

export const jwtUtils = {
  generateAccessToken: (payload: Omit<JWTPayload, "type">): string => {
    return jwt.sign({ ...payload, type: "access" }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn as jwt.SignOptions["expiresIn"],
    });
  },

  generateRefreshToken: (payload: Omit<JWTPayload, "type">): string => {
    return jwt.sign({ ...payload, type: "refresh" }, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn as jwt.SignOptions["expiresIn"],
    });
  },

  verifyAccessToken: (token: string): JWTPayload => {
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as JWTPayload;
      if (decoded.type !== "access") {
        throw new AuthenticationError("Invalid token type");
      }
      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new AuthenticationError("Token expired");
      }
      throw new AuthenticationError("Invalid token");
    }
  },

  verifyRefreshToken: (token: string): JWTPayload => {
    try {
      const decoded = jwt.verify(token, config.jwt.refreshSecret) as JWTPayload;
      if (decoded.type !== "refresh") {
        throw new AuthenticationError("Invalid token type");
      }
      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new AuthenticationError("Refresh token expired");
      }
      throw new AuthenticationError("Invalid refresh token");
    }
  },

  decode: (token: string): JWTPayload | null => {
    try {
      return jwt.decode(token) as JWTPayload;
    } catch {
      return null;
    }
  },
};

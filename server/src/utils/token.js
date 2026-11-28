
import jwt from "jsonwebtoken";

import { AUTH_CONFIG } from "../config/auth.config.js";

export const generateToken = (userId) => {
  return jwt.sign(
    {},
    process.env.JWT_SECRET,
    {
      subject: String(userId),
      expiresIn: process.env.JWT_EXPIRES_IN,
      algorithm: "HS256",
      issuer: "nexus-ai",
      audience: "nexus-ai-client",
    }
  );
};

export const verifyToken = (token) => {
  return jwt.verify(
    token,
    process.env.JWT_SECRET,
    {
      algorithms: ["HS256"],
      issuer: "nexus-ai",
      audience: "nexus-ai-client",
    }
  );
};

export const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
});

export const setAuthCookie = (res, token) => {
  res.cookie(
    AUTH_CONFIG.COOKIE_NAME,
    token,
    {
      ...getCookieOptions(),
      maxAge: AUTH_CONFIG.COOKIE_MAX_AGE,
    }
  );
};

export const clearAuthCookie = (res) => {
  res.clearCookie(
    AUTH_CONFIG.COOKIE_NAME,
    getCookieOptions()
  );
};


import { rateLimit } from "express-rate-limit";

import { AUTH_CONFIG } from "../config/auth.config.js";

export const authRateLimiter = rateLimit({
  windowMs: AUTH_CONFIG.RATE_LIMIT_WINDOW,
  limit: AUTH_CONFIG.RATE_LIMIT_MAX,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many attempts. Please try again later.",
  },
});

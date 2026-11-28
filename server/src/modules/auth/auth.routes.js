
import express from "express";

import {
  register,
  login,
  logout,
  me,
} from "./auth.controller.js";

import {
  requireAuth,
} from "../../middlewares/auth.middleware.js";

import {
  authRateLimiter,
} from "../../middlewares/rateLimit.middleware.js";

const router = express.Router();

router.post("/register", authRateLimiter, register);

router.post("/login", authRateLimiter, login);

router.post("/logout", logout);

router.get("/me", requireAuth, me);

export default router;

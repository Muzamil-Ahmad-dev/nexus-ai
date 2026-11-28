
import mongoose from "mongoose";

import User from "../modules/auth/user.model.js";
import { verifyToken } from "../utils/token.js";
import { AUTH_CONFIG } from "../config/auth.config.js";

export const requireAuth = async (req, res, next) => {
  const token = req.cookies?.[AUTH_CONFIG.COOKIE_NAME];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  let decoded;

  try {
    decoded = verifyToken(token);
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session",
    });
  }

  if (
    typeof decoded.sub !== "string" ||
    !mongoose.isValidObjectId(decoded.sub)
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid session",
    });
  }

  try {
    const user = await User.findById(decoded.sub);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (error) {
    console.error("Auth middleware error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication service unavailable",
    });
  }
};

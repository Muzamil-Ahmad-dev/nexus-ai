import rateLimit from "express-rate-limit";

import {
  EXTRACTION_CONFIG,
} from "../config/extraction.config.js";

export const extractionRateLimiter = rateLimit({
  windowMs:
    EXTRACTION_CONFIG.RATE_LIMIT_WINDOW_MS,

  limit:
    EXTRACTION_CONFIG.MAX_EXTRACTIONS_PER_USER,

  standardHeaders: "draft-7",

  legacyHeaders: false,

  keyGenerator: req =>
    `document-extraction:${req.user.id}`,

  handler: (req, res) => {
    return res.status(429).json({
      success: false,

      code: "EXTRACTION_RATE_LIMIT_EXCEEDED",

      message:
        "Too many extraction requests. Please try again later.",
    });
  },
});

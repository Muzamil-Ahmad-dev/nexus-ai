import rateLimit from "express-rate-limit";

export const documentUploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 20,

  standardHeaders: "draft-7",

  legacyHeaders: false,

  keyGenerator: (req) => {
    return `document-upload:${req.user.id}`;
  },

  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message:
        "Too many upload requests. Please try again later.",
    });
  },
});


const SAFE_METHODS = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
]);

export const protectCSRF = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");

  if (origin !== process.env.CLIENT_URL) {
    return res.status(403).json({
      success: false,
      message: "Request origin not allowed",
    });
  }

  next();
};

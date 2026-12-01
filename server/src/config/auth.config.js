
export const AUTH_CONFIG = {
  COOKIE_NAME: "nexus_token",

  PASSWORD_SALT_ROUNDS: 12,

  MIN_PASSWORD_LENGTH: 8,

  MAX_PASSWORD_BYTES: 72,

  COOKIE_MAX_AGE: 24 * 60 * 60 * 1000,

  RATE_LIMIT_WINDOW: 15 * 60 * 1000,

  RATE_LIMIT_MAX: 20,
};

export const validateAuthConfig = () => {
  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 64
  ) {
    throw new Error(
      "JWT_SECRET must contain at least 64 characters"
    );
  }

  if (!process.env.CLIENT_URL) {
    throw new Error("CLIENT_URL is not configured");
  }

  if (process.env.JWT_EXPIRES_IN !== "1d") {
    throw new Error("JWT_EXPIRES_IN must be 1d");
  }
};


import { z } from "zod";

import { AUTH_CONFIG } from "../config/auth.config.js";

const emailSchema = z
  .string()
  .trim()
  .max(254)
  .email("Please enter a valid email")
  .toLowerCase();

const passwordSchema = z
  .string()
  .min(
    AUTH_CONFIG.MIN_PASSWORD_LENGTH,
    "Password must contain at least 8 characters"
  )
  .refine(
    (value) =>
      Buffer.byteLength(value, "utf8") <=
      AUTH_CONFIG.MAX_PASSWORD_BYTES,
    "Password must not exceed 72 bytes"
  );

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(100),

    email: emailSchema,

    password: passwordSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

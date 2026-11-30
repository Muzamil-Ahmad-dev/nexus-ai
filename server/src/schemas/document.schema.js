import { z } from "zod";

import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

export const documentIdSchema = z
  .string()
  .regex(
    /^[a-fA-F0-9]{24}$/,
    "Invalid document ID"
  );

export const documentQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int()
      .min(1)
      .max(10000)
      .default(1),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(DOCUMENT_CONFIG.MAX_PAGE_SIZE)
      .default(DOCUMENT_CONFIG.DEFAULT_PAGE_SIZE),
  })
  .strict();

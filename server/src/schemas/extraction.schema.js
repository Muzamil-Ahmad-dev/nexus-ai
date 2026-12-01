import { z } from "zod";

import {
  EXTRACTION_CONFIG,
} from "../config/extraction.config.js";

import {
  documentIdSchema,
} from "./document.schema.js";

const decimalInteger = (min, max) =>
  z.preprocess(
    value => {
      if (
        typeof value === "string" &&
        /^[0-9]+$/.test(value)
      ) {
        return Number(value);
      }

      return value;
    },
    z.number().int().min(min).max(max)
  );

export const extractionParamsSchema = z
  .object({
    id: documentIdSchema,
  })
  .strict();

export const extractionBodySchema = z
  .object({
    force: z.boolean().default(false),
  })
  .strict()
  .prefault({});

export const retryBodySchema = z
  .object({})
  .strict()
  .prefault({});

export const extractedTextQuerySchema = z
  .object({
    offset: decimalInteger(
      0,
      EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS
    ).default(0),

    limit: decimalInteger(
      1,
      EXTRACTION_CONFIG.MAX_TEXT_PAGE_SIZE
    ).default(
      EXTRACTION_CONFIG.PREVIEW_CHARACTER_LIMIT
    ),
  })
  .strict();

export const extractedPageParamsSchema = z
  .object({
    id: documentIdSchema,

    pageNumber: decimalInteger(
      1,
      EXTRACTION_CONFIG.MAX_PDF_PAGES
    ),
  })
  .strict();

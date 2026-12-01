import {
  EXTRACTION_CONFIG,
} from "../../../config/extraction.config.js";

import {
  ExtractionError,
} from "./extractionError.js";

export const normalizeText = (text) => {
  if (typeof text !== "string") {
    throw new ExtractionError(
      "Invalid extracted text",
      "INVALID_TEXT"
    );
  }

  if (
    text.length >
    EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS
  ) {
    throw new ExtractionError(
      "Extracted text exceeds character limit",
      "CHARACTER_LIMIT_EXCEEDED",
      413
    );
  }

  const normalized = text
    
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2028\u2029]/g, "\n")
    .replace(/\f/g, "\n")
    .replace(/\uFEFF/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/[\x00-\x08\x0B\x0E-\x1F\x7F-\x9F]/g, " ")
    .replace(/[ \t]+$/gm, "")
    .replace(/^[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .normalize("NFC");

  if (
    normalized.length >
    EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS
  ) {
    throw new ExtractionError(
      "Normalized text exceeds character limit",
      "CHARACTER_LIMIT_EXCEEDED",
      413
    );
  }

  return normalized;
};

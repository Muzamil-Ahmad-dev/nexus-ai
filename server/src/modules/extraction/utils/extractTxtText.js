import { TextDecoder } from "node:util";

import {
  EXTRACTION_CONFIG,
} from "../../../config/extraction.config.js";

import {
  DOCUMENT_CONFIG,
} from "../../../config/document.config.js";

import {
  ExtractionError,
} from "./extractionError.js";

export const extractTxtText = (buffer) => {
  const startedAt = performance.now();

  if (!Buffer.isBuffer(buffer)) {
    throw new ExtractionError(
      "Invalid document buffer",
      "INVALID_BUFFER"
    );
  }

  if (buffer.length === 0) {
    throw new ExtractionError(
      "Text document is empty",
      "EMPTY_DOCUMENT"
    );
  }

  if (buffer.length > DOCUMENT_CONFIG.MAX_FILE_SIZE) {
    throw new ExtractionError(
      "Document exceeds file size limit",
      "FILE_SIZE_LIMIT_EXCEEDED",
      413
    );
  }

  let text;

  try {
    const decoder = new TextDecoder("utf-8", {
      fatal: true,
    });

    text = decoder.decode(buffer);

  } catch {
    throw new ExtractionError(
      "Document contains invalid UTF-8 encoding",
      "INVALID_ENCODING",
      415
    );
  }

  if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)) {
    throw new ExtractionError(
      "Document contains unsupported control characters",
      "INVALID_TEXT_CONTENT",
      415
    );
  }

  if (text.trim().length === 0) {
    throw new ExtractionError(
      "No readable text found in document",
      "NO_READABLE_TEXT"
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

  return {
    text,
    pages: [],
    pageCount: 0,
    characterCount: text.length,
    extractionDurationMs: Math.round(
      performance.now() - startedAt
    ),
  };
};

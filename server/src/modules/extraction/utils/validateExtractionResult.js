import {
  EXTRACTION_CONFIG,
} from "../../../config/extraction.config.js";

import {
  ExtractionError,
} from "./extractionError.js";

const invalidResult = (message, code) => {
  throw new ExtractionError(message, code);
};

export const validateExtractionResult = (
  result,
  extension
) => {
  if (
    !EXTRACTION_CONFIG.SUPPORTED_EXTENSIONS.includes(
      extension
    )
  ) {
    throw new ExtractionError(
      "Unsupported document extension",
      "UNSUPPORTED_EXTENSION",
      415
    );
  }

  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result)
  ) {
    invalidResult(
      "Invalid extraction result",
      "INVALID_EXTRACTION_RESULT"
    );
  }

  const {
    text,
    pages,
    pageCount,
    characterCount,
    extractionDurationMs,
  } = result;

  if (typeof text !== "string") {
    invalidResult(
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

  if (!text.trim()) {
    invalidResult(
      "Document contains no readable text",
      "NO_READABLE_TEXT"
    );
  }

  if (
    !Number.isInteger(characterCount) ||
    characterCount !== text.length
  ) {
    invalidResult(
      "Character count does not match text",
      "CHARACTER_COUNT_MISMATCH"
    );
  }

  if (
    !Number.isInteger(extractionDurationMs) ||
    extractionDurationMs < 0
  ) {
    invalidResult(
      "Invalid extraction duration",
      "INVALID_EXTRACTION_DURATION"
    );
  }

  if (!Array.isArray(pages)) {
    invalidResult(
      "Invalid document pages",
      "INVALID_PAGES"
    );
  }

  if (
    !Number.isInteger(pageCount) ||
    pageCount < 0 ||
    pageCount !== pages.length
  ) {
    invalidResult(
      "Page count does not match pages",
      "PAGE_COUNT_MISMATCH"
    );
  }

  if (
    pageCount >
    EXTRACTION_CONFIG.MAX_PDF_PAGES
  ) {
    throw new ExtractionError(
      "Document exceeds page limit",
      "PAGE_LIMIT_EXCEEDED",
      413
    );
  }

  if (extension === ".txt") {
    if (pageCount !== 0) {
      invalidResult(
        "TXT documents must not contain PDF pages",
        "INVALID_TXT_PAGES"
      );
    }
  }

  if (extension === ".pdf") {
    if (pageCount === 0) {
      invalidResult(
        "PDF must contain at least one page",
        "INVALID_PDF_PAGES"
      );
    }

    let combinedLength = 0;

    for (const [index, page] of pages.entries()) {
      if (
        !page ||
        typeof page !== "object" ||
        Array.isArray(page) ||
        page.pageNumber !== index + 1 ||
        typeof page.text !== "string"
      ) {
        invalidResult(
          "Invalid PDF page structure",
          "INVALID_PAGE_RESULT"
        );
      }

      combinedLength += page.text.length;

      if (index > 0) {
        combinedLength += 2;
      }

      if (
        combinedLength >
        EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS
      ) {
        throw new ExtractionError(
          "Combined page text exceeds character limit",
          "CHARACTER_LIMIT_EXCEEDED",
          413
        );
      }
    }

    const combinedText = pages
      .map(page => page.text)
      .join("\n\n");

    if (combinedText !== text) {
      invalidResult(
        "Combined page text does not match document text",
        "PAGE_TEXT_MISMATCH"
      );
    }
  }

  return {
    text,
    pages: pages.map(page => ({
      pageNumber: page.pageNumber,
      text: page.text,
    })),
    pageCount,
    characterCount,
    extractionDurationMs,
  };
};

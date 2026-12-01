import {
  normalizeText,
} from "./normalizeText.js";

import {
  validateExtractionResult,
} from "./validateExtractionResult.js";

export const normalizeExtractionResult = (
  result,
  extension
) => {
  const validated = validateExtractionResult(
    result,
    extension
  );

  const pages = validated.pages.map(page => ({
    pageNumber: page.pageNumber,
    text: normalizeText(page.text),
  }));

  const text = extension === ".pdf"
    ? pages.map(page => page.text).join("\n\n")
    : normalizeText(validated.text);

  const normalized = {
    text,
    pages,
    pageCount: pages.length,
    characterCount: text.length,
    extractionDurationMs:
      validated.extractionDurationMs,
  };

  return validateExtractionResult(
    normalized,
    extension
  );
};

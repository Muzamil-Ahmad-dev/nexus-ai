export const EXTRACTION_CONFIG = Object.freeze({
  PREVIEW_CHARACTER_LIMIT: 10000,

  MAX_TEXT_PAGE_SIZE: 20000,

  MAX_EXTRACTED_CHARACTERS: 2000000,

  MAX_PDF_PAGES: 500,

  REQUEST_TIMEOUT_MS: 90000,

  STATUS: Object.freeze({
    UPLOADED: "uploaded",
    PROCESSING: "processing",
    READY: "ready",
    FAILED: "failed",
  }),
});

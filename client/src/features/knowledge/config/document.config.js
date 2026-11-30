export const DOCUMENT_CONFIG = Object.freeze({
  MAX_FILE_SIZE: 10 * 1024 * 1024,

  MAX_DOCUMENTS_PER_USER: 50,

  ALLOWED_EXTENSIONS: Object.freeze([
    ".pdf",
    ".txt",
  ]),

  ALLOWED_MIME_TYPES: Object.freeze([
    "application/pdf",
    "text/plain",
  ]),

  ACCEPTED_FILE_TYPES: ".pdf,.txt",

  DEFAULT_PAGE_SIZE: 20,
});

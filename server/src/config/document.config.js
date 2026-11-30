import { fileURLToPath } from "node:url";

export const DOCUMENT_CONFIG = Object.freeze({
  MAX_FILE_SIZE: 10 * 1024 * 1024,

  MAX_FILES_PER_REQUEST: 1,

  MAX_DOCUMENTS_PER_USER: 50,

  ALLOWED_MIME_TYPES: Object.freeze([
    "application/pdf",
    "text/plain",
  ]),

  ALLOWED_EXTENSIONS: Object.freeze([
    ".pdf",
    ".txt",
  ]),

  STORAGE_DIRECTORY: fileURLToPath(
    new URL("../../storage/documents/", import.meta.url)
  ),

  DEFAULT_PAGE_SIZE: 20,

  MAX_PAGE_SIZE: 50,
});

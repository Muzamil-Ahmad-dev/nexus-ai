import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

const MIME_BY_EXTENSION = {
  ".pdf": "application/pdf",
  ".txt": "text/plain",
};

export const validateFile = (file) => {
  if (!file || typeof file.name !== "string") {
    throw new Error("Please select a document");
  }

  const filename = file.name.trim();

  if (
    !filename ||
    filename.length > 255 ||
    /[\x00-\x1F\x7F]/.test(filename)
  ) {
    throw new Error("Invalid document filename");
  }

  const dotIndex = filename.lastIndexOf(".");

  const extension =
    dotIndex >= 0
      ? filename.slice(dotIndex).toLowerCase()
      : "";

  if (
    !DOCUMENT_CONFIG.ALLOWED_EXTENSIONS.includes(extension)
  ) {
    throw new Error("Only PDF and TXT files are supported");
  }

  if (!Number.isInteger(file.size) || file.size <= 0) {
    throw new Error("Document cannot be empty");
  }

  if (file.size > DOCUMENT_CONFIG.MAX_FILE_SIZE) {
    throw new Error("Document exceeds the 10 MiB size limit");
  }

  const mimeType = MIME_BY_EXTENSION[extension];

  if (file.type && file.type !== mimeType) {
    throw new Error("File extension and MIME type do not match");
  }

  return {
    extension,
    mimeType,
  };
};

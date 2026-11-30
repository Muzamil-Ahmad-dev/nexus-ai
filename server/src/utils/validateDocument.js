import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { TextDecoder } from "node:util";

import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

const MIME_BY_EXTENSION = Object.freeze({
  ".pdf": "application/pdf",
  ".txt": "text/plain",
});

const createValidationError = (message, statusCode = 400) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
};

export const validateDocumentMetadata = (file) => {
  if (!file || typeof file.originalname !== "string") {
    throw createValidationError("Document file is required");
  }

  const originalName = path.win32
    .basename(file.originalname)
    .trim();

  if (
    !originalName ||
    originalName.length > 255 ||
    /[\x00-\x1F\x7F]/.test(originalName)
  ) {
    throw createValidationError("Invalid document filename");
  }

  const extension = path
    .extname(originalName)
    .toLowerCase();

  if (
    !DOCUMENT_CONFIG.ALLOWED_EXTENSIONS.includes(extension)
  ) {
    throw createValidationError(
      "Only PDF and TXT files are supported",
      415
    );
  }

  const mimeType = MIME_BY_EXTENSION[extension];

  if (
    !DOCUMENT_CONFIG.ALLOWED_MIME_TYPES.includes(file.mimetype) ||
    file.mimetype !== mimeType
  ) {
    throw createValidationError(
      "File extension and MIME type do not match",
      415
    );
  }

  return {
    originalName,
    extension,
    mimeType,
  };
};

export const validateDocumentContent = (file) => {
  const metadata = validateDocumentMetadata(file);

  if (
    !Buffer.isBuffer(file.buffer) ||
    file.buffer.length === 0
  ) {
    throw createValidationError("Document cannot be empty");
  }

  if (
    file.buffer.length > DOCUMENT_CONFIG.MAX_FILE_SIZE
  ) {
    throw createValidationError(
      "Document exceeds the 10 MB size limit",
      413
    );
  }

  if (metadata.extension === ".pdf") {
    const header = file.buffer
      .subarray(0, 8)
      .toString("latin1");

    if (!/^%PDF-\d\.\d$/.test(header)) {
      throw createValidationError(
        "Invalid PDF file signature",
        415
      );
    }
  }

  if (metadata.extension === ".txt") {
    let text;

    try {
      text = new TextDecoder("utf-8", {
        fatal: true,
      }).decode(file.buffer);
    } catch {
      throw createValidationError(
        "TXT file must contain valid UTF-8 text",
        415
      );
    }

    if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)) {
      throw createValidationError(
        "TXT file contains unsupported binary data",
        415
      );
    }

    if (!text.trim()) {
      throw createValidationError(
        "Text document cannot be empty"
      );
    }
  }

  return {
    ...metadata,

    storedName: `${randomUUID()}${metadata.extension}`,

    size: file.buffer.length,

    checksum: createHash("sha256")
      .update(file.buffer)
      .digest("hex"),
  };
};

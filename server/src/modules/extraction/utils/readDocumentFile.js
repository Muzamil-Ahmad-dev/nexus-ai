import path from "node:path";

import { open } from "node:fs/promises";

import { createHash } from "node:crypto";

import {
  DOCUMENT_CONFIG,
} from "../../../config/document.config.js";

import {
  ExtractionError,
} from "./extractionError.js";

export const readDocumentFile = async (document) => {
  if (
    !document ||
    typeof document.storedName !== "string" ||
    !/^[a-f0-9-]{36}\.(pdf|txt)$/.test(
      document.storedName
    )
  ) {
    throw new ExtractionError(
      "Invalid stored document name",
      "INVALID_STORAGE_NAME"
    );
  }

  if (
    !DOCUMENT_CONFIG.ALLOWED_EXTENSIONS.includes(
      document.extension
    ) ||
    path.extname(document.storedName) !==
      document.extension
  ) {
    throw new ExtractionError(
      "Unsupported document extension",
      "UNSUPPORTED_EXTENSION",
      415
    );
  }

  if (
    !Number.isInteger(document.size) ||
    document.size < 1 ||
    document.size > DOCUMENT_CONFIG.MAX_FILE_SIZE
  ) {
    throw new ExtractionError(
      "Invalid document size",
      "INVALID_FILE_SIZE"
    );
  }

  if (
    typeof document.checksum !== "string" ||
    !/^[a-f0-9]{64}$/.test(document.checksum)
  ) {
    throw new ExtractionError(
      "Invalid document checksum",
      "INVALID_CHECKSUM"
    );
  }

  const filePath = path.join(
    DOCUMENT_CONFIG.STORAGE_DIRECTORY,
    document.storedName
  );

  let fileHandle;

  try {
    fileHandle = await open(filePath, "r");

    const stats = await fileHandle.stat();

    if (!stats.isFile()) {
      throw new ExtractionError(
        "Stored document is not a regular file",
        "INVALID_FILE"
      );
    }

    if (stats.size !== document.size) {
      throw new ExtractionError(
        "Document size verification failed",
        "SIZE_MISMATCH"
      );
    }

    const buffer = Buffer.alloc(document.size + 1);

    let offset = 0;

    while (offset < buffer.length) {
      const { bytesRead } = await fileHandle.read(
        buffer,
        offset,
        buffer.length - offset,
        offset
      );

      if (bytesRead === 0) break;

      offset += bytesRead;
    }

    if (offset !== document.size) {
      throw new ExtractionError(
        "Document size changed during reading",
        "SIZE_MISMATCH"
      );
    }

    const content = buffer.subarray(0, offset);

    const checksum = createHash("sha256")
      .update(content)
      .digest("hex");

    if (checksum !== document.checksum) {
      throw new ExtractionError(
        "Document integrity verification failed",
        "CHECKSUM_MISMATCH"
      );
    }

    return content;

  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }

    if (error.code === "ENOENT") {
      throw new ExtractionError(
        "Original document file is missing",
        "FILE_NOT_FOUND",
        404
      );
    }

    throw new ExtractionError(
      "Unable to read stored document",
      "FILE_READ_FAILED",
      500
    );

  } finally {
    if (fileHandle) {
      await fileHandle.close();
    }
  }
};

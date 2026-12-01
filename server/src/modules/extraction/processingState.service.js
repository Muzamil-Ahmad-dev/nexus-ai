import { randomUUID } from "node:crypto";

import Document from "../documents/document.model.js";

import {
  EXTRACTION_CONFIG,
} from "../../config/extraction.config.js";

import {
  ExtractionError,
} from "./utils/extractionError.js";

const { STATUS } = EXTRACTION_CONFIG;

const conflict = () => new ExtractionError(
  "Document processing state has changed",
  "PROCESSING_CONFLICT",
  409
);

export const beginProcessing = async (
  userId,
  documentId,
  { force = false, retryOnly = false } = {}
) => {
  if (force && retryOnly) {
    throw new ExtractionError(
      "Force and retry-only options cannot be combined",
      "INVALID_PROCESSING_OPTIONS",
      400
    );
  }

  const allowedStatuses = retryOnly
    ? [STATUS.FAILED]
    : [STATUS.UPLOADED, STATUS.FAILED];

  if (force === true && !retryOnly) {
    allowedStatuses.push(STATUS.READY);
  }

  const processingToken = randomUUID();

  const document = await Document.findOneAndUpdate(
    {
      _id: documentId,
      userId,
      status: { $in: allowedStatuses },
    },
    {
      $set: {
        status: STATUS.PROCESSING,
        processingToken,
        processingStartedAt: new Date(),
        errorMessage: "",
        processedAt: null,
        pageCount: 0,
        characterCount: 0,
        chunkCount: 0,
      },
      $inc: {
        processingAttempts: 1,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).select("+processingToken");

  if (!document) {
    const exists = await Document.exists({
      _id: documentId,
      userId,
    });

    if (!exists) {
      throw new ExtractionError(
        "Document not found",
        "DOCUMENT_NOT_FOUND",
        404
      );
    }

    throw conflict();
  }

  return document;
};

const updateProcessingState = async (
  userId,
  documentId,
  processingToken,
  updates
) => {
  if (
    typeof processingToken !== "string" ||
    !processingToken
  ) {
    throw conflict();
  }

  const document = await Document.findOneAndUpdate(
    {
      _id: documentId,
      userId,
      status: STATUS.PROCESSING,
      processingToken,
    },
    {
      $set: {
        ...updates,
        processingToken: null,
        processingStartedAt: null,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).select("-storedName -checksum -userId -processingToken");

  if (!document) {
    throw conflict();
  }

  return document;
};

export const completeProcessing = async (
  userId,
  documentId,
  processingToken,
  result
) => {
  if (
    !result ||
    !Number.isInteger(result.pageCount) ||
    result.pageCount < 0 ||
    result.pageCount > EXTRACTION_CONFIG.MAX_PDF_PAGES ||
    !Number.isInteger(result.characterCount) ||
    result.characterCount < 1 ||
    result.characterCount >
      EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS
  ) {
    throw new ExtractionError(
      "Invalid processing result metadata",
      "INVALID_PROCESSING_METADATA",
      422
    );
  }

  return updateProcessingState(
    userId,
    documentId,
    processingToken,
    {
      status: STATUS.READY,
      pageCount: result.pageCount,
      characterCount: result.characterCount,
      chunkCount: 0,
      errorMessage: "",
      processedAt: new Date(),
    }
  );
};

export const failProcessing = async (
  userId,
  documentId,
  processingToken,
  safeMessage = "Document extraction failed"
) => {
  const errorMessage =
    typeof safeMessage === "string" &&
    safeMessage.trim()
      ? safeMessage.trim().slice(
          0,
          EXTRACTION_CONFIG.MAX_ERROR_MESSAGE_LENGTH
        )
      : "Document extraction failed";

  return updateProcessingState(
    userId,
    documentId,
    processingToken,
    {
      status: STATUS.FAILED,
      pageCount: 0,
      characterCount: 0,
      chunkCount: 0,
      errorMessage,
      processedAt: null,
    }
  );
};

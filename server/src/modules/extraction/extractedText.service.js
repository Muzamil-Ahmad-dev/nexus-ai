import Document from "../documents/document.model.js";
import DocumentText from "./documentText.model.js";

import {
  EXTRACTION_CONFIG,
} from "../../config/extraction.config.js";

import {
  ExtractionError,
} from "./utils/extractionError.js";

import {
  validateExtractionResult,
} from "./utils/validateExtractionResult.js";

export const saveExtractedText = async (
  userId,
  documentId,
  processingToken,
  result
) => {
  if (
    typeof processingToken !== "string" ||
    !processingToken
  ) {
    throw new ExtractionError(
      "Invalid processing token",
      "PROCESSING_CONFLICT",
      409
    );
  }

  const document = await Document.findOne({
    _id: documentId,
    userId,
    status: EXTRACTION_CONFIG.STATUS.PROCESSING,
    processingToken,
  });

  if (!document) {
    throw new ExtractionError(
      "Document processing state has changed",
      "PROCESSING_CONFLICT",
      409
    );
  }

  const validated = validateExtractionResult(
    result,
    document.extension
  );

  let extracted = await DocumentText.findOne({
    documentId,
    userId,
  });

  const payload = {
    text: validated.text,
    pages: validated.pages,
    pageCount: validated.pageCount,
    characterCount: validated.characterCount,
    extractionDurationMs:
      validated.extractionDurationMs,
    sourceChecksum: document.checksum,
    extractionVersion:
      EXTRACTION_CONFIG.EXTRACTION_VERSION,
  };

  if (extracted) {
    extracted.set(payload);
  } else {
    extracted = new DocumentText({
      documentId,
      userId,
      ...payload,
    });
  }

  try {
    await extracted.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new ExtractionError(
        "Extracted text record already exists",
        "EXTRACTION_RECORD_CONFLICT",
        409
      );
    }

    throw error;
  }

  return {
    id: extracted._id.toString(),
    pageCount: extracted.pageCount,
    characterCount: extracted.characterCount,
    extractionVersion:
      extracted.extractionVersion,
    extractionDurationMs:
      extracted.extractionDurationMs,
  };
};

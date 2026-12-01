import DocumentText from "./documentText.model.js";

import {
  acquireDocumentLock,
} from "../../utils/documentLock.js";



import {
  beginProcessing,
  completeProcessing,
  failProcessing,
} from "./processingState.service.js";

import {
  saveExtractedText,
} from "./extractedText.service.js";

import {
  extractDocumentText,
} from "./utils/extractDocumentText.js";

import {
  reserveExtractionSlot,
} from "../../utils/extractionCapacity.js";

import {
  ExtractionError,
} from "./utils/extractionError.js";

const publicErrors = {
  NO_READABLE_TEXT:
    "No readable text found in the document",

  PASSWORD_PROTECTED_PDF:
    "Password-protected PDFs are not supported",

  PDF_PARSE_FAILED:
    "Unable to read the PDF document",

  FILE_NOT_FOUND:
    "Original document file is missing",

  CHECKSUM_MISMATCH:
    "Original document integrity check failed",

  SIZE_MISMATCH:
    "Original document size has changed",

  PAGE_LIMIT_EXCEEDED:
    "PDF exceeds the supported page limit",

  CHARACTER_LIMIT_EXCEEDED:
    "Document exceeds the extracted text limit",

  EXTRACTION_TIMEOUT:
    "Document extraction timed out",

  EXTRACTION_BUSY:
    "Extraction service is busy. Please retry",
};

const getSafeErrorMessage = error =>
  Object.hasOwn(publicErrors, error?.code)
    ? publicErrors[error.code]
    : "Document extraction failed";

export const processDocument = async (
  userId,
  documentId,
  { force = false, retryOnly = false } = {}
) => {
  const release = acquireDocumentLock(userId);

  let processingToken = null;
  let releaseSlot = null;

  try {
    releaseSlot = reserveExtractionSlot();

    const document = await beginProcessing(
      userId,
      documentId,
      { force, retryOnly }
    );

    processingToken = document.processingToken;

    const result = await extractDocumentText(
      document
    );

    const saved = await saveExtractedText(
      userId,
      documentId,
      processingToken,
      result
    );

    const completed = await completeProcessing(
      userId,
      documentId,
      processingToken,
      saved
    );

    return {
      document: completed,
      extraction: saved,
    };

  } catch (error) {
    if (processingToken) {
      try {
        await failProcessing(
          userId,
          documentId,
          processingToken,
          getSafeErrorMessage(error)
        );

        await DocumentText.deleteMany({
          documentId,
          userId,
        });
      } catch (stateError) {
        console.error(
          "Processing state recovery required:",
          stateError.code ?? stateError.name
        );
      }
    }

    if (error instanceof ExtractionError) {
      throw new ExtractionError(
        processingToken
          ? getSafeErrorMessage(error)
          : error.message,
        error.code,
        error.statusCode
      );
    }

    console.error(
      "Document processing error:",
      error?.code ?? error?.name ?? "UnknownError"
    );

    throw new ExtractionError(
      "Document processing failed",
      "PROCESSING_FAILED",
      500
    );

  } finally {
    releaseSlot?.();
    release();
  }
};

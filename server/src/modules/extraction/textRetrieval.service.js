import Document from "../documents/document.model.js";
import DocumentText from "./documentText.model.js";

import {
  EXTRACTION_CONFIG,
} from "../../config/extraction.config.js";

import {
  acquireDocumentLock,
} from "../../utils/documentLock.js";

import {
  ExtractionError,
} from "./utils/extractionError.js";

import {
  paginateText,
} from "./utils/paginateText.js";

const withReadyDocument = async (
  userId,
  documentId,
  callback
) => {
  const release = acquireDocumentLock(userId);

  try {
    const document = await Document.findOne({
      _id: documentId,
      userId,
    })
      .select(
        "_id extension status checksum pageCount characterCount"
      )
      .lean();

    if (!document) {
      throw new ExtractionError(
        "Document not found",
        "DOCUMENT_NOT_FOUND",
        404
      );
    }

    if (
      document.status !==
      EXTRACTION_CONFIG.STATUS.READY
    ) {
      throw new ExtractionError(
        "Document text is not ready",
        "DOCUMENT_NOT_READY",
        409
      );
    }

    return await callback(document);

  } finally {
    release();
  }
};

const getExtractionFilter = (
  userId,
  document
) => ({
  documentId: document._id,
  userId,
  sourceChecksum: document.checksum,
  extractionVersion:
    EXTRACTION_CONFIG.EXTRACTION_VERSION,
  pageCount: document.pageCount,
  characterCount: document.characterCount,
});

const inconsistentExtraction = () =>
  new ExtractionError(
    "Extracted text is unavailable. Please re-extract the document.",
    "EXTRACTION_DATA_UNAVAILABLE",
    409
  );

export const getExtractedText = async (
  userId,
  documentId,
  {
    offset = 0,
    limit = EXTRACTION_CONFIG.PREVIEW_CHARACTER_LIMIT,
  } = {}
) => {
  return withReadyDocument(
    userId,
    documentId,
    async document => {
      const extracted = await DocumentText.findOne(
        getExtractionFilter(userId, document)
      )
        .select(
          "text pageCount characterCount extractionVersion extractionDurationMs updatedAt"
        )
        .lean();

      if (
        !extracted ||
        typeof extracted.text !== "string" ||
        extracted.text.length !== document.characterCount
      ) {
        throw inconsistentExtraction();
      }

      return {
        documentId: document._id.toString(),

        pageCount: extracted.pageCount,
        characterCount: extracted.characterCount,
        extractionVersion: extracted.extractionVersion,
        extractionDurationMs: extracted.extractionDurationMs,
        updatedAt: extracted.updatedAt,

        ...paginateText(
          extracted.text,
          offset,
          limit
        ),
      };
    }
  );
};

export const getExtractedPage = async (
  userId,
  documentId,
  pageNumber,
  {
    offset = 0,
    limit = EXTRACTION_CONFIG.PREVIEW_CHARACTER_LIMIT,
  } = {}
) => {
  return withReadyDocument(
    userId,
    documentId,
    async document => {
      if (document.extension !== ".pdf") {
        throw new ExtractionError(
          "Page retrieval is only available for PDF documents",
          "PAGE_RETRIEVAL_UNSUPPORTED",
          400
        );
      }

      if (
        !Number.isInteger(pageNumber) ||
        pageNumber < 1 ||
        pageNumber > document.pageCount
      ) {
        throw new ExtractionError(
          "PDF page not found",
          "PAGE_NOT_FOUND",
          404
        );
      }

      const extracted = await DocumentText.findOne(
        getExtractionFilter(userId, document),
        {
          pageCount: 1,
          extractionVersion: 1,
          updatedAt: 1,

          pages: {
            $elemMatch: { pageNumber },
          },
        }
      ).lean();

      const page = extracted?.pages?.[0];

      if (
        !page ||
        page.pageNumber !== pageNumber ||
        typeof page.text !== "string"
      ) {
        throw inconsistentExtraction();
      }

      return {
        documentId: document._id.toString(),
        pageNumber,
        pageCount: extracted.pageCount,
        characterCount: page.text.length,
        extractionVersion: extracted.extractionVersion,
        updatedAt: extracted.updatedAt,

        ...paginateText(
          page.text,
          offset,
          limit
        ),
      };
    }
  );
};

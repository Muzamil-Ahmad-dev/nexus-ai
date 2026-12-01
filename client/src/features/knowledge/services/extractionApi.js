import {
  apiRequest,
} from "../../../services/apiClient.js";

import {
  EXTRACTION_CONFIG,
} from "../config/extraction.config.js";

const documentPath = (documentId) => {
  if (
    typeof documentId !== "string" ||
    !/^[a-f0-9]{24}$/i.test(documentId)
  ) {
    throw new Error("Invalid document ID");
  }

  return `/documents/${encodeURIComponent(documentId)}`;
};

const buildPagination = (
  offset = 0,
  limit = EXTRACTION_CONFIG.PREVIEW_CHARACTER_LIMIT
) => {
  if (
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS
  ) {
    throw new Error("Invalid text offset");
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > EXTRACTION_CONFIG.MAX_TEXT_PAGE_SIZE
  ) {
    throw new Error("Invalid text limit");
  }

  return new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
  }).toString();
};

const createProcessingSignal = (signal) => {
  const timeout = AbortSignal.timeout(
    EXTRACTION_CONFIG.REQUEST_TIMEOUT_MS
  );

  return signal
    ? AbortSignal.any([signal, timeout])
    : timeout;
};

export const extractDocument = async (
  documentId,
  { force = false } = {},
  signal
) => {
  if (typeof force !== "boolean") {
    throw new Error("Invalid force option");
  }

  return apiRequest(
    `${documentPath(documentId)}/extract`,
    {
      method: "POST",
      body: { force },
      signal: createProcessingSignal(signal),
    }
  );
};

export const retryDocumentExtraction = async (
  documentId,
  signal
) => {
  return apiRequest(
    `${documentPath(documentId)}/retry`,
    {
      method: "POST",
      body: {},
      signal: createProcessingSignal(signal),
    }
  );
};

export const getExtractedText = async (
  documentId,
  {
    offset = 0,
    limit = EXTRACTION_CONFIG.PREVIEW_CHARACTER_LIMIT,
  } = {},
  signal
) => {
  const query = buildPagination(offset, limit);

  return apiRequest(
    `${documentPath(documentId)}/text?${query}`,
    {
      method: "GET",
      signal,
      cache: "no-store",
    }
  );
};

export const getExtractedPage = async (
  documentId,
  pageNumber,
  {
    offset = 0,
    limit = EXTRACTION_CONFIG.PREVIEW_CHARACTER_LIMIT,
  } = {},
  signal
) => {
  if (
    !Number.isInteger(pageNumber) ||
    pageNumber < 1 ||
    pageNumber > EXTRACTION_CONFIG.MAX_PDF_PAGES
  ) {
    throw new Error("Invalid PDF page number");
  }

  const query = buildPagination(offset, limit);

  return apiRequest(
    `${documentPath(documentId)}/text/pages/${pageNumber}?${query}`,
    {
      method: "GET",
      signal,
      cache: "no-store",
    }
  );
};

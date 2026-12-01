import {
  extractionParamsSchema,
  extractionBodySchema,
  retryBodySchema,
  extractedTextQuerySchema,
  extractedPageParamsSchema,
} from "../../schemas/extraction.schema.js";

import {
  processDocument,
} from "./documentProcessing.service.js";

import {
  getExtractedText,
  getExtractedPage,
} from "./textRetrieval.service.js";

import {
  ExtractionError,
} from "./utils/extractionError.js";

const allowedStatusCodes = new Set([
  400,
  404,
  409,
  413,
  415,
  422,
  429,
  503,
  504,
]);

const validationError = (res, result) =>
  res.status(400).json({
    success: false,
    code: "VALIDATION_ERROR",
    message: "Invalid request",

    errors: result.error.issues.map(issue => ({
      field: issue.path.join(".") || "request",
      message: issue.message,
    })),
  });

const handleError = (res, error) => {
  if (
    error instanceof ExtractionError &&
    allowedStatusCodes.has(error.statusCode)
  ) {
    return res.status(error.statusCode).json({
      success: false,
      code: error.code,
      message: error.message,
    });
  }

  if (error?.statusCode === 409) {
    return res.status(409).json({
      success: false,
      code: "DOCUMENT_OPERATION_CONFLICT",
      message: "Another document operation is in progress.",
    });
  }

  console.error(
    "Extraction controller error:",
    error?.name,
    error?.code
  );

  return res.status(500).json({
    success: false,
    code: "INTERNAL_SERVER_ERROR",
    message: "Document operation failed. Please try again.",
  });
};

export const extract = async (req, res) => {
  const params = extractionParamsSchema.safeParse(
    req.params
  );

  if (!params.success) {
    return validationError(res, params);
  }

  const body = extractionBodySchema.safeParse(
    req.body
  );

  if (!body.success) {
    return validationError(res, body);
  }

  try {
    const result = await processDocument(
      req.user.id,
      params.data.id,
      { force: body.data.force }
    );

    return res.status(200).json({
      success: true,
      message: "Document text extracted successfully",
      ...result,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

export const retry = async (req, res) => {
  const params = extractionParamsSchema.safeParse(
    req.params
  );

  if (!params.success) {
    return validationError(res, params);
  }

  const body = retryBodySchema.safeParse(
    req.body
  );

  if (!body.success) {
    return validationError(res, body);
  }

  try {
    const result = await processDocument(
      req.user.id,
      params.data.id,
      { retryOnly: true }
    );

    return res.status(200).json({
      success: true,
      message: "Document extraction retry completed",
      ...result,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

export const getText = async (req, res) => {
  const params = extractionParamsSchema.safeParse(
    req.params
  );

  if (!params.success) {
    return validationError(res, params);
  }

  const query = extractedTextQuerySchema.safeParse(
    req.query
  );

  if (!query.success) {
    return validationError(res, query);
  }

  try {
    const result = await getExtractedText(
      req.user.id,
      params.data.id,
      query.data
    );

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      ...result,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

export const getPage = async (req, res) => {
  const params = extractedPageParamsSchema.safeParse(
    req.params
  );

  if (!params.success) {
    return validationError(res, params);
  }

  const query = extractedTextQuerySchema.safeParse(
    req.query
  );

  if (!query.success) {
    return validationError(res, query);
  }

  try {
    const result = await getExtractedPage(
      req.user.id,
      params.data.id,
      params.data.pageNumber,
      query.data
    );

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      ...result,
    });

  } catch (error) {
    return handleError(res, error);
  }
};

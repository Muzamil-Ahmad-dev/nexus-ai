import {
  createDocument,
  getDocuments,
  getDocumentById,
  deleteDocument,
} from "./document.service.js";

import {
  documentIdSchema,
  documentQuerySchema,
} from "../../schemas/document.schema.js";

const validationError = (res, error) => {
  return res.status(400).json({
    success: false,
    message: "Validation failed",

    errors: error.issues.map((issue) => ({
      field: issue.path.join(".") || "id",
      message: issue.message,
    })),
  });
};

const handleError = (res, error) => {
  const allowedStatusCodes = [
    400,
    404,
    409,
    413,
    415,
    429,
  ];

  const statusCode = allowedStatusCodes.includes(
    error.statusCode
  )
    ? error.statusCode
    : 500;

  if (statusCode === 500) {
    console.error(
      "Document operation failed:",
      error.message
    );
  }

  return res.status(statusCode).json({
    success: false,

    message:
      statusCode === 500
        ? "Document operation failed"
        : error.message,
  });
};

export const upload = async (req, res) => {
  try {
    const document = await createDocument(
      req.user.id,
      req.file,
      req.documentMetadata
    );

    return res.status(201).json({
      success: true,
      message: "Document uploaded successfully",
      document,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getAll = async (req, res) => {
  const validation = documentQuerySchema.safeParse(
    req.query
  );

  if (!validation.success) {
    return validationError(
      res,
      validation.error
    );
  }

  try {
    const { page, limit } = validation.data;

    const data = await getDocuments(
      req.user.id,
      page,
      limit
    );

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getById = async (req, res) => {
  const validation = documentIdSchema.safeParse(
    req.params.id
  );

  if (!validation.success) {
    return validationError(
      res,
      validation.error
    );
  }

  try {
    const document = await getDocumentById(
      req.user.id,
      validation.data
    );

    return res.status(200).json({
      success: true,
      document,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const remove = async (req, res) => {
  const validation = documentIdSchema.safeParse(
    req.params.id
  );

  if (!validation.success) {
    return validationError(
      res,
      validation.error
    );
  }

  try {
    const data = await deleteDocument(
      req.user.id,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
      ...data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

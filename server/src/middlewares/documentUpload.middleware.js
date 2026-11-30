import multer from "multer";

import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

import {
  validateDocumentMetadata,
  validateDocumentContent,
} from "../utils/validateDocument.js";

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: DOCUMENT_CONFIG.MAX_FILE_SIZE + 1,
    files: DOCUMENT_CONFIG.MAX_FILES_PER_REQUEST,
    fields: 0,
    parts: 2,
    fieldNameSize: 100,
  },

  fileFilter: (req, file, callback) => {
    try {
      validateDocumentMetadata(file);

      callback(null, true);
    } catch (error) {
      callback(error);
    }
  },
});

const uploadSingleDocument = upload.single("document");

export const uploadDocument = (req, res, next) => {
  if (!req.is("multipart/form-data")) {
    return res.status(415).json({
      success: false,
      message: "Multipart form data is required",
    });
  }

  uploadSingleDocument(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const messages = {
        LIMIT_FILE_SIZE: "Document exceeds the 10 MB size limit",
        LIMIT_FILE_COUNT: "Only one document is allowed",
        LIMIT_UNEXPECTED_FILE: "Use the document upload field",
        LIMIT_FIELD_COUNT: "Unexpected form fields",
        LIMIT_PART_COUNT: "Too many multipart sections",
      };

      return res.status(
        error.code === "LIMIT_FILE_SIZE" ? 413 : 400
      ).json({
        success: false,
        message: messages[error.code] || "Invalid file upload",
      });
    }

    if (error) {
      return res.status(
        error.statusCode === 415 ? 415 : 400
      ).json({
        success: false,
        message: error.statusCode
          ? error.message
          : "Invalid multipart upload",
      });
    }

    try {
      req.documentMetadata = validateDocumentContent(
        req.file
      );

      next();
    } catch (error) {
      return res.status(
        error.statusCode || 500
      ).json({
        success: false,
        message: error.statusCode
          ? error.message
          : "Document validation failed",
      });
    }
  });
};

import path from "node:path";

import {
  open,
  unlink,
} from "node:fs/promises";

import Document from "./document.model.js";
import DocumentText from "../extraction/documentText.model.js";

import {
  DOCUMENT_CONFIG,
} from "../../config/document.config.js";

import {
  acquireDocumentLock,
} from "../../utils/documentLock.js";

const createError = (message, statusCode) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
};

const getStoragePath = (storedName) => {
  if (
    typeof storedName !== "string" ||
    !/^[a-f0-9-]{36}\.(pdf|txt)$/.test(storedName)
  ) {
    throw new Error("Invalid stored document filename");
  }

  return path.join(
    DOCUMENT_CONFIG.STORAGE_DIRECTORY,
    storedName
  );
};

const removeStoredFile = async (filePath) => {
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
};

const sanitizeDocument = (document) => {
  const data =
    typeof document.toObject === "function"
      ? document.toObject()
      : { ...document };

  delete data.storedName;
  delete data.checksum;
  delete data.processingToken;
  delete data.userId;

  return data;
};

export const createDocument = async (
  userId,
  file,
  metadata
) => {
  const release = acquireDocumentLock(userId);

  let filePath = null;
  let fileWritten = false;

  try {
    const existingDocument = await Document.exists({
      userId,
      checksum: metadata.checksum,
    });

    if (existingDocument) {
      throw createError(
        "This document has already been uploaded",
        409
      );
    }

    const documentCount =
      await Document.countDocuments({ userId });

    if (
      documentCount >=
      DOCUMENT_CONFIG.MAX_DOCUMENTS_PER_USER
    ) {
      throw createError(
        "Maximum document limit reached",
        409
      );
    }

    const document = new Document({
      userId,
      originalName: metadata.originalName,
      storedName: metadata.storedName,
      mimeType: metadata.mimeType,
      extension: metadata.extension,
      size: metadata.size,
      checksum: metadata.checksum,
      status: "uploaded",
    });

    await document.validate();

    filePath = getStoragePath(
      document.storedName
    );

    const fileHandle = await open(filePath, "wx", 0o600);

    fileWritten = true;

    try {
      await fileHandle.writeFile(file.buffer);
    } finally {
      await fileHandle.close();
    }

    await document.save();

    return sanitizeDocument(document);
  } catch (error) {
    if (fileWritten && filePath) {
      try {
        await removeStoredFile(filePath);
      } catch (cleanupError) {
        console.error(
          "Document cleanup failed:",
          cleanupError.message
        );
      }
    }

    if (error.code === 11000) {
      throw createError(
        "Document already exists",
        409
      );
    }

    throw error;
  } finally {
    release();
  }
};

export const getDocuments = async (
  userId,
  page = 1,
  limit = DOCUMENT_CONFIG.DEFAULT_PAGE_SIZE
) => {
  const filter = { userId };

  const skip = (page - 1) * limit;

  const [documents, total] = await Promise.all([
    Document.find(filter)
      .select("-storedName -checksum -userId")
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    Document.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    documents,

    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
    },
  };
};

export const getDocumentById = async (
  userId,
  documentId
) => {
  const document = await Document.findOne({
    _id: documentId,
    userId,
  })
    .select("-storedName -checksum -userId")
    .lean();

  if (!document) {
    throw createError(
      "Document not found",
      404
    );
  }

  return document;
};

export const deleteDocument = async (
  userId,
  documentId
) => {
  const release = acquireDocumentLock(userId);

  try {
    const document = await Document.findOne({
      _id: documentId,
      userId,
    });

    if (!document) {
      throw createError(
        "Document not found",
        404
      );
    }

    if (document.status === "processing") {
      throw createError(
        "Document is currently being processed",
        409
      );
    }

    const filePath = getStoragePath(
      document.storedName
    );

    await DocumentText.deleteMany({
      documentId: document._id,
      userId,
    });

    await removeStoredFile(filePath);

    const result = await Document.deleteOne({
      _id: documentId,
      userId,
    });

    if (result.deletedCount !== 1) {
      throw createError(
        "Document could not be deleted",
        409
      );
    }

    return {
      id: documentId.toString(),
    };
  } finally {
    release();
  }
};

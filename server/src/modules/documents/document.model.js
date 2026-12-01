import mongoose from "mongoose";

import {
  DOCUMENT_CONFIG,
} from "../../config/document.config.js";

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },

    storedName: {
      type: String,
      required: true,
      immutable: true,
      match: /^[a-f0-9-]{36}\.(pdf|txt)$/,
    },

    mimeType: {
      type: String,
      required: true,
      enum: DOCUMENT_CONFIG.ALLOWED_MIME_TYPES,
    },

    extension: {
      type: String,
      required: true,
      enum: DOCUMENT_CONFIG.ALLOWED_EXTENSIONS,
    },

    size: {
      type: Number,
      required: true,
      min: 1,
      max: DOCUMENT_CONFIG.MAX_FILE_SIZE,
      validate: Number.isInteger,
    },

    checksum: {
      type: String,
      required: true,
      immutable: true,
      match: /^[a-f0-9]{64}$/,
    },

    status: {
      type: String,
      enum: [
        "uploaded",
        "processing",
        "ready",
        "failed",
      ],
      default: "uploaded",
    },

    pageCount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    characterCount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    chunkCount: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    errorMessage: {
      type: String,
      default: "",
      maxlength: 1000,
    },

    processingStartedAt: {
      type: Date,
      default: null,
    },

    processingAttempts: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    processingToken: {
      type: String,
      default: null,
      select: false,
    },

    processedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

documentSchema.index({
  userId: 1,
  createdAt: -1,
  _id: -1,
});

documentSchema.index(
  { storedName: 1 },
  { unique: true }
);

documentSchema.index(
  { userId: 1, checksum: 1 },
  { unique: true }
);

documentSchema.index({
  userId: 1,
  status: 1,
});

const Document = mongoose.model(
  "Document",
  documentSchema
);

export default Document;

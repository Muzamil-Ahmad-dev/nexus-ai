import mongoose from "mongoose";

import {
  EXTRACTION_CONFIG,
} from "../../config/extraction.config.js";

const pageSchema = new mongoose.Schema(
  {
    pageNumber: {
      type: Number,
      required: true,
      min: 1,
      max: EXTRACTION_CONFIG.MAX_PDF_PAGES,
      validate: Number.isInteger,
    },

    text: {
      type: String,
      default: "",
      maxlength:
        EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS,
    },
  },
  {
    _id: false,
  }
);

const documentTextSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      immutable: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    text: {
      type: String,
      required: true,
      minlength:
        EXTRACTION_CONFIG.MIN_EXTRACTED_CHARACTERS,
      maxlength:
        EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS,
    },

    pages: {
      type: [pageSchema],
      default: [],

      validate: {
        validator: function (pages) {
          if (!Array.isArray(pages)) {
            return false;
          }

          if (pages.some(page =>
            !page || typeof page.text !== "string"
          )) {
            return false;
          }

          if (
            pages.length >
            EXTRACTION_CONFIG.MAX_PDF_PAGES
          ) {
            return false;
          }

          return pages.every(
            (page, index) =>
              page.pageNumber === index + 1
          );
        },

        message: "Invalid document page sequence",
      },
    },

    pageCount: {
      type: Number,
      required: true,
      min: 0,
      max: EXTRACTION_CONFIG.MAX_PDF_PAGES,
      validate: Number.isInteger,
    },

    characterCount: {
      type: Number,
      required: true,
      min: EXTRACTION_CONFIG.MIN_EXTRACTED_CHARACTERS,
      max: EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS,
      validate: Number.isInteger,
    },

    sourceChecksum: {
      type: String,
      required: true,
      match: /^[a-f0-9]{64}$/,
    },

    extractionVersion: {
      type: Number,
      required: true,
      default: EXTRACTION_CONFIG.EXTRACTION_VERSION,
      min: 1,
      validate: Number.isInteger,
    },

    extractionDurationMs: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

documentTextSchema.pre("validate", function () {
  if (
    typeof this.text === "string" &&
    this.text.trim().length === 0
  ) {
    this.invalidate(
      "text",
      "Extracted text cannot be empty"
    );
  }

  if (
    typeof this.text === "string" &&
    this.characterCount !== this.text.length
  ) {
    this.invalidate(
      "characterCount",
      "Character count must match text length"
    );
  }

  if (!Array.isArray(this.pages)) {
    this.invalidate(
      "pages",
      "Pages must be an array"
    );

    return;
  }

  if (this.pages.some(page =>
    !page || typeof page.text !== "string"
  )) {
    this.invalidate(
      "pages",
      "Invalid page structure"
    );

    return;
  }

  if (this.pageCount !== this.pages.length) {
    this.invalidate(
      "pageCount",
      "Page count must match extracted pages"
    );
  }

  const pageCharacters = this.pages.reduce(
    (total, page) => total + page.text.length,
    0
  ) + Math.max(0, this.pages.length - 1) * 2;

  if (
    pageCharacters >
    EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS
  ) {
    this.invalidate(
      "pages",
      "Combined page text exceeds character limit"
    );

    return;
  }

  if (this.pages.length > 0) {
    const combinedText = this.pages
      .map(page => page.text)
      .join("\n\n");

    if (combinedText !== this.text) {
      this.invalidate(
        "text",
        "Document text must match combined page text"
      );
    }
  }

});

documentTextSchema.index(
  { documentId: 1 },
  { unique: true }
);

documentTextSchema.index({
  userId: 1,
  updatedAt: -1,
});

const DocumentText = mongoose.model(
  "DocumentText",
  documentTextSchema
);

export default DocumentText;

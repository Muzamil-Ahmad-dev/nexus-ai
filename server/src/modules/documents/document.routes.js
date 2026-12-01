import { Router } from "express";

import {
  upload,
  getAll,
  getById,
  remove,
} from "./document.controller.js";

import {
  uploadDocument,
} from "../../middlewares/documentUpload.middleware.js";

import {
  documentUploadRateLimiter,
} from "../../middlewares/documentRateLimit.middleware.js";

import {
  extractionRateLimiter,
} from "../../middlewares/extractionRateLimit.middleware.js";

import {
  extract,
  retry,
  getText,
  getPage,
} from "../extraction/extraction.controller.js";

const router = Router();

// Document ingestion
router.post(
  "/",
  documentUploadRateLimiter,
  uploadDocument,
  upload
);

router.get("/", getAll);

// Document extraction
router.post(
  "/:id/extract",
  extractionRateLimiter,
  extract
);

router.post(
  "/:id/retry",
  extractionRateLimiter,
  retry
);

// Extracted text retrieval
router.get(
  "/:id/text/pages/:pageNumber",
  getPage
);

router.get(
  "/:id/text",
  getText
);

// Document management
router.get("/:id", getById);

router.delete("/:id", remove);

export default router;

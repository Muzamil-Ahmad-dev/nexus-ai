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

const router = Router();

router.post(
  "/",
  documentUploadRateLimiter,
  uploadDocument,
  upload
);

router.get("/", getAll);

router.get("/:id", getById);

router.delete("/:id", remove);

export default router;

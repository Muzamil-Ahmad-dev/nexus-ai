 import express from "express";

import {
  sendMessage,
  streamMessage,
} from "./chat.controller.js";

const router = express.Router();

// Normal chat endpoint
router.post("/", sendMessage);

// Streaming chat endpoint
router.post("/stream", streamMessage);

export default router;
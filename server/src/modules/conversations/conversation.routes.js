 import express from "express";

import {
  create,
  getAll,
  getById,
  update,
  remove,
  getConversationMessages,
} from "./conversation.controller.js";

const router = express.Router();

router.post("/", create);

router.get("/", getAll);

router.get("/:id/messages", getConversationMessages);

router.get("/:id", getById);

router.patch("/:id", update);

router.delete("/:id", remove);

export default router;
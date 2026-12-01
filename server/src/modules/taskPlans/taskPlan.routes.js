
import express from "express";

import {
  create,
  getAll,
  getById,
  updateTask,
  remove,
} from "./taskPlan.controller.js";

const router = express.Router();

router.post("/", create);

router.get("/", getAll);

router.get("/:id", getById);

router.patch("/:id/tasks/:taskId", updateTask);

router.delete("/:id", remove);

export default router;

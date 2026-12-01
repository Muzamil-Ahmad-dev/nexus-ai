import express from "express";

import {
  createTaskPlan,
} from "./structured.controller.js";

const router = express.Router();

router.post("/task-plan", createTaskPlan);

export default router;
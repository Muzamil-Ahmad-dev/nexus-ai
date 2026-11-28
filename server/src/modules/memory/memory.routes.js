import express from "express";
import { summarizeMemory } from "./memory.controller.js";

const router = express.Router();

router.post("/summarize", summarizeMemory);

export default router;

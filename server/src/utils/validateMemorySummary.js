import { MEMORY_CONFIG } from "../config/memory.config.js";

export const validateMemorySummary = (summary = "") => {
  if (typeof summary !== "string") {
    throw new Error("Memory summary must be a string");
  }

  if (summary.length > MEMORY_CONFIG.MAX_SUMMARY_LENGTH) {
    throw new Error("Memory summary is too long");
  }

  return summary.trim();
};
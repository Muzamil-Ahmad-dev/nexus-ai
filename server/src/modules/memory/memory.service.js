import ai from "../../config/gemini.js";
import { MEMORY_CONFIG } from "../../config/memory.config.js";
import { MEMORY_SUMMARY_PROMPT } from "../../prompts/memory.prompts.js";

export const generateMemorySummary = async (
  messages,
  previousSummary = ""
) => {
  const memoryInput = JSON.stringify({
    previousSummary,
    conversation: messages,
  });

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: memoryInput,
    config: {
      systemInstruction: MEMORY_SUMMARY_PROMPT,
      temperature: MEMORY_CONFIG.SUMMARY_TEMPERATURE,
      maxOutputTokens: MEMORY_CONFIG.SUMMARY_MAX_OUTPUT_TOKENS,
    },
  });

  const summary = response.text?.trim();

  if (!summary) {
    throw new Error("Failed to generate memory summary");
  }

  if (summary.length > MEMORY_CONFIG.MAX_SUMMARY_LENGTH) {
    throw new Error("Generated memory summary is too long");
  }

  return summary;
};

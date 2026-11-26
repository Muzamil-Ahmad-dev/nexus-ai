 import ai from "../../config/gemini.js";
import { SYSTEM_PROMPTS } from "../../prompts/system.prompts.js";

export const generateReply = async (
  message,
  mode = "general"
) => {
  const systemInstruction =
    SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.general;

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: message,
    config: {
      systemInstruction,
    },
  });

  return response.text;
};
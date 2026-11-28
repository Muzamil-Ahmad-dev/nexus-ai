 import ai from "../../config/gemini.js";
import { SYSTEM_PROMPTS } from "../../prompts/system.prompts.js";
import { DEFAULT_AI_SETTINGS } from "../../config/ai.config.js";

export const generateReply = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS
) => {
  const systemInstruction =
    SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.general;

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: message,

    config: {
      systemInstruction,
      temperature: settings.temperature,
      topP: settings.topP,
      maxOutputTokens: settings.maxOutputTokens,
    },
  });

  return response.text;
};
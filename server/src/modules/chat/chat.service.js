 import ai from "../../config/gemini.js";
import { SYSTEM_PROMPTS } from "../../prompts/system.prompts.js";
import { DEFAULT_AI_SETTINGS } from "../../config/ai.config.js";

const buildAIConfig = (mode, settings) => {
  return {
    systemInstruction:
      SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.general,

    temperature: settings.temperature,
    topP: settings.topP,
    maxOutputTokens: settings.maxOutputTokens,
  };
};

// Normal AI response
export const generateReply = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS
) => {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: message,
    config: buildAIConfig(mode, settings),
  });

  return response.text;
};

// Streaming AI response
export const generateStreamingReply = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS
) => {
  const stream = await ai.models.generateContentStream({
    model: process.env.GEMINI_MODEL,
    contents: message,
    config: buildAIConfig(mode, settings),
  });

  return stream;
};
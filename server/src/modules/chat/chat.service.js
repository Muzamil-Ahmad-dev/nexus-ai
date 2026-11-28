 import ai from "../../config/gemini.js";

import { SYSTEM_PROMPTS } from "../../prompts/system.prompts.js";

import { DEFAULT_AI_SETTINGS } from "../../config/ai.config.js";

// Build AI generation configuration
const buildAIConfig = (mode, settings) => {
  return {
    systemInstruction:
      SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.general,

    temperature: settings.temperature,

    topP: settings.topP,

    maxOutputTokens: settings.maxOutputTokens,
  };
};

// Build conversation context for Gemini
const buildContents = (message, history = []) => {
  const contents = history.map((item) => ({
    role: item.role === "assistant" ? "model" : "user",

    parts: [
      {
        text: item.content,
      },
    ],
  }));

  // Add the latest user message
  contents.push({
    role: "user",

    parts: [
      {
        text: message,
      },
    ],
  });

  return contents;
};

// Normal AI response
export const generateReply = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS,
  history = []
) => {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,

    contents: buildContents(message, history),

    config: buildAIConfig(mode, settings),
  });

  return response.text;
};

// Streaming AI response
export const generateStreamingReply = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS,
  history = []
) => {
  const stream = await ai.models.generateContentStream({
    model: process.env.GEMINI_MODEL,

    contents: buildContents(message, history),

    config: buildAIConfig(mode, settings),
  });

  return stream;
};
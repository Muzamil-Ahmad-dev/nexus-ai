import { DEFAULT_AI_SETTINGS } from "../config/ai.config.js";

export const validateAISettings = (settings = {}) => {
  if (
    !settings ||
    typeof settings !== "object" ||
    Array.isArray(settings)
  ) {
    throw new Error("Invalid AI settings");
  }

  const {
    temperature = DEFAULT_AI_SETTINGS.temperature,
    topP = DEFAULT_AI_SETTINGS.topP,
    maxOutputTokens = DEFAULT_AI_SETTINGS.maxOutputTokens,
  } = settings;

  if (
    !Number.isFinite(temperature) ||
    temperature < 0 ||
    temperature > 2
  ) {
    throw new Error("Temperature must be between 0 and 2");
  }

  if (
    !Number.isFinite(topP) ||
    topP < 0 ||
    topP > 1
  ) {
    throw new Error("Top P must be between 0 and 1");
  }

  if (
    !Number.isInteger(maxOutputTokens) ||
    maxOutputTokens < 128 ||
    maxOutputTokens > 4096
  ) {
    throw new Error(
      "Max output tokens must be between 128 and 4096"
    );
  }

  return {
    temperature,
    topP,
    maxOutputTokens,
  };
};
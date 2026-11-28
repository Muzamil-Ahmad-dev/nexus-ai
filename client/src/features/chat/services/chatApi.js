 import { DEFAULT_AI_SETTINGS } from "./../../../../src/config/ai.config";

const API_URL = import.meta.env.VITE_API_URL;

export const sendMessage = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS
) => {
  const response = await fetch(`${API_URL}/chat`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      message,
      mode,
      settings,
    }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || "Something went wrong"
    );
  }

  return data.reply;
};
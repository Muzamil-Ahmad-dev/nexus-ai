
import { DEFAULT_AI_SETTINGS } from "../../../config/ai.config";

const API_URL = import.meta.env.VITE_API_URL;

// Normal chat API
export const sendMessage = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS,
  history = [],
  summary = ""
) => {
  const response = await fetch(`${API_URL}/chat`, {
    method: "POST",

    credentials: "include",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      message,
      mode,
      settings,
      history,
      summary,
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

// Streaming chat API
export const streamMessage = async (
  message,
  mode,
  settings,
  onChunk,
  signal,
  history = [],
  summary = ""
) => {
  const response = await fetch(`${API_URL}/chat/stream`, {
    method: "POST",

    credentials: "include",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      message,
      mode,
      settings,
      history,
      summary,
    }),

    signal,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new Error(
      data.message || "Failed to start AI stream"
    );
  }

  if (!response.body) {
    throw new Error("Streaming is not supported");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let completed = false;

  const processLine = (line) => {
    if (!line.trim()) return;

    const data = JSON.parse(line);

    if (data.type === "delta") {
      onChunk(data.text);
    }

    if (data.type === "error") {
      throw new Error(data.message);
    }

    if (data.type === "done") {
      completed = true;
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        buffer += decoder.decode();
        break;
      }

      buffer += decoder.decode(value, {
        stream: true,
      });

      const lines = buffer.split("\n");

      buffer = lines.pop() || "";

      for (const line of lines) {
        processLine(line);
      }

      if (completed) break;
    }

    if (buffer.trim()) {
      processLine(buffer);
    }

    if (!completed) {
      throw new Error("AI stream ended unexpectedly");
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Stream may already be closed
    }

    reader.releaseLock();
  }
};

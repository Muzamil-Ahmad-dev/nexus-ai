import { DEFAULT_AI_SETTINGS } from "../../../config/ai.config.js";
import { apiRequest, apiFetch } from "../../../services/apiClient.js";

const buildPayload = (
  message,
  mode,
  settings,
  history,
  summary,
  conversationId
) => {
  if (conversationId) {
    return {
      message,
      mode,
      settings,
      conversationId,
    };
  }

  return {
    message,
    mode,
    settings,
    history,
    summary,
  };
};

export const sendMessage = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS,
  history = [],
  summary = "",
  conversationId = null
) => {
  return apiRequest("/chat", {
    method: "POST",
    body: buildPayload(
      message,
      mode,
      settings,
      history,
      summary,
      conversationId
    ),
  });
};

export const streamMessage = async (
  message,
  mode = "general",
  settings = DEFAULT_AI_SETTINGS,
  onChunk,
  signal,
  history = [],
  summary = "",
  conversationId = null
) => {
  const response = await apiFetch("/chat/stream", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
    },
    body: JSON.stringify(
      buildPayload(
        message,
        mode,
        settings,
        history,
        summary,
        conversationId
      )
    ),
    signal,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    const error = new Error(
      data?.message || "Failed to stream AI response"
    );

    error.status = response.status;

    throw error;
  }

  if (!response.body) {
    throw new Error("Streaming response is unavailable");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let completion = null;

  const processLine = (line) => {
    if (!line.trim()) return;

    const event = JSON.parse(line);

    if (event.type === "delta") {
      if (typeof event.text !== "string") {
        throw new Error("Invalid streaming chunk");
      }

      onChunk?.(event.text);
    }

    if (event.type === "error") {
      throw new Error(
        event.message || "AI streaming failed"
      );
    }

    if (event.type === "done") {
      completion = event;
    }
  };

  try {
    while (true) {
      signal?.throwIfAborted();

      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, {
        stream: true,
      });

      const lines = buffer.split("\n");

      buffer = lines.pop() || "";

      for (const line of lines) {
        processLine(line);
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      processLine(buffer);
    }

    signal?.throwIfAborted();

    if (!completion) {
      throw new Error(
        "Stream ended without completion"
      );
    }

    return completion;
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Reader may already be closed.
    }

    reader.releaseLock();
  }
};
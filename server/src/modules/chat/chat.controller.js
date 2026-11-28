 import {
  generateReply,
  generateStreamingReply,
} from "./chat.service.js";

import { SYSTEM_PROMPTS } from "../../prompts/system.prompts.js";

import { validateAISettings } from "../../utils/validateAISettings.js";

import { validateHistory } from "../../utils/validateHistory.js";

import { validateMemorySummary } from "../../utils/validateMemorySummary.js";

import { CONTEXT_CONFIG } from "../../config/context.config.js";

const validateChatRequest = (body) => {
  const {
    message,
    mode = "general",
    settings = {},
    history = [],
    summary = "",
  } = body || {};

  if (typeof message !== "string" || !message.trim()) {
    throw new Error("Message is required");
  }

  if (message.length > CONTEXT_CONFIG.MAX_MESSAGE_LENGTH) {
    throw new Error("Message is too long");
  }

  if (
    typeof mode !== "string" ||
    !Object.hasOwn(SYSTEM_PROMPTS, mode)
  ) {
    throw new Error("Invalid AI mode");
  }

  return {
    message: message.trim(),
    mode,
    settings: validateAISettings(settings),
    history: validateHistory(history),
    summary: validateMemorySummary(summary),
  };
};

export const sendMessage = async (req, res) => {
  let input;

  try {
    input = validateChatRequest(req.body);
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  try {
    const reply = await generateReply(
      input.message,
      input.mode,
      input.settings,
      input.history,
      input.summary
    );

    return res.status(200).json({
      success: true,
      mode: input.mode,
      settings: input.settings,
      reply,
    });
  } catch (error) {
    console.error("Chat error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to generate AI response",
    });
  }
};

export const streamMessage = async (req, res) => {
  let input;

  try {
    input = validateChatRequest(req.body);
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  let disconnected = false;

  res.on("close", () => {
    disconnected = true;
  });

  const writeChunk = (data) => {
    if (
      !disconnected &&
      !res.writableEnded &&
      !res.destroyed
    ) {
      res.write(JSON.stringify(data) + "\n");
    }
  };

  try {
    const stream = await generateStreamingReply(
      input.message,
      input.mode,
      input.settings,
      input.history,
      input.summary
    );

    if (disconnected) return;

    res.status(200);

    res.setHeader(
      "Content-Type",
      "application/x-ndjson; charset=utf-8"
    );

    res.setHeader(
      "Cache-Control",
      "no-cache, no-transform"
    );

    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();

    for await (const chunk of stream) {
      if (disconnected) break;

      const text = chunk.text;

      if (text) {
        writeChunk({
          type: "delta",
          text,
        });
      }
    }

    if (!disconnected) {
      writeChunk({
        type: "done",
      });

      res.end();
    }
  } catch (error) {
    console.error("Streaming error:", error.message);

    if (disconnected || res.destroyed) return;

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Failed to start AI stream",
      });
    }

    writeChunk({
      type: "error",
      message: "Failed to generate AI response",
    });

    res.end();
  }
};
import { generateMemorySummary } from "./memory.service.js";
import { MEMORY_CONFIG } from "../../config/memory.config.js";
import { CONTEXT_CONFIG } from "../../config/context.config.js";

const validateMemoryRequest = (body) => {
  const { messages, previousSummary = "" } = body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error("Conversation messages are required");
  }

  if (messages.length > MEMORY_CONFIG.MAX_BATCH_MESSAGES) {
    throw new Error("Too many conversation messages");
  }

  if (
    typeof previousSummary !== "string" ||
    previousSummary.length > MEMORY_CONFIG.MAX_SUMMARY_LENGTH
  ) {
    throw new Error("Invalid previous memory summary");
  }

  let totalCharacters = 0;

  const validatedMessages = messages.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("Invalid memory message");
    }

    const { role, content } = item;

    if (!["user", "assistant"].includes(role)) {
      throw new Error("Invalid memory message role");
    }

    if (
      typeof content !== "string" ||
      !content.trim() ||
      content.length > CONTEXT_CONFIG.MAX_MESSAGE_LENGTH
    ) {
      throw new Error("Invalid memory message content");
    }

    totalCharacters += content.length;

    return {
      role,
      content: content.trim(),
    };
  });

  if (totalCharacters > MEMORY_CONFIG.MAX_BATCH_CHARACTERS) {
    throw new Error("Conversation batch is too large");
  }

  return {
    messages: validatedMessages,
    previousSummary: previousSummary.trim(),
  };
};

export const summarizeMemory = async (req, res) => {
  let input;

  try {
    input = validateMemoryRequest(req.body);
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  try {
    const summary = await generateMemorySummary(
      input.messages,
      input.previousSummary
    );

    return res.status(200).json({
      success: true,
      summary,
    });
  } catch (error) {
    console.error("Memory error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to summarize conversation memory",
    });
  }
};

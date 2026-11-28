import { CONTEXT_CONFIG } from "../config/context.config.js";

export const validateHistory = (history = []) => {
  if (!Array.isArray(history)) {
    throw new Error("Conversation history must be an array");
  }

  const recentHistory = history.slice(
    -CONTEXT_CONFIG.MAX_HISTORY_MESSAGES
  );

  const validatedHistory = recentHistory.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("Invalid history message");
    }

    const { role, content } = item;

    if (!["user", "assistant"].includes(role)) {
      throw new Error("Invalid conversation role");
    }

    if (
      typeof content !== "string" ||
      !content.trim()
    ) {
      throw new Error("Invalid conversation content");
    }

    if (content.length > CONTEXT_CONFIG.MAX_MESSAGE_LENGTH) {
      throw new Error("History message is too long");
    }

    return {
      role,
      content: content.trim(),
    };
  });

  const limitedHistory = [];

  let totalCharacters = 0;

  // Preserve the most recent messages first
  for (let i = validatedHistory.length - 1; i >= 0; i--) {
    const item = validatedHistory[i];

    if (
      totalCharacters + item.content.length >
      CONTEXT_CONFIG.MAX_HISTORY_CHARACTERS
    ) {
      break;
    }

    limitedHistory.unshift(item);

    totalCharacters += item.content.length;
  }

  // Conversation should start with a user message
  while (
    limitedHistory.length &&
    limitedHistory[0].role === "assistant"
  ) {
    limitedHistory.shift();
  }

  return limitedHistory;
};
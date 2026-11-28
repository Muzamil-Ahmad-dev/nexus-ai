import { CONTEXT_CONFIG } from "../../../config/context.config";

export const prepareHistory = (messages = []) => {
  const recentMessages = messages
    .filter(
      (item) =>
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string" &&
        item.content.trim()
    )
    .slice(-CONTEXT_CONFIG.MAX_HISTORY_MESSAGES);

  const history = [];

  let totalCharacters = 0;

  for (let i = recentMessages.length - 1; i >= 0; i--) {
    const item = recentMessages[i];

    const content = item.content
      .trim()
      .slice(0, CONTEXT_CONFIG.MAX_MESSAGE_LENGTH);

    if (
      totalCharacters + content.length >
      CONTEXT_CONFIG.MAX_HISTORY_CHARACTERS
    ) {
      break;
    }

    history.unshift({
      role: item.role,
      content,
    });

    totalCharacters += content.length;
  }

  while (
    history.length &&
    history[0].role === "assistant"
  ) {
    history.shift();
  }

  return history;
};
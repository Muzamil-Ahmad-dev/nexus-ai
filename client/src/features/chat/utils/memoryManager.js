import { MEMORY_CONFIG } from "../../../config/memory.config";

import { CONTEXT_CONFIG } from "../../../config/context.config";

import { summarizeMemory } from "../services/memoryApi";

export const createEmptyMemory = () => ({
  summary: "",
  messages: [],
});

const countCharacters = (messages) =>
  messages.reduce(
    (total, item) => total + item.content.length,
    0
  );

export const addCompletedTurn = (
  memory,
  userMessage,
  assistantMessage
) => {
  if (!userMessage.trim() || !assistantMessage.trim()) {
    return memory;
  }

  return {
    ...memory,

    messages: [
      ...memory.messages,

      {
        role: "user",
        content: userMessage.trim(),
      },

      {
        role: "assistant",
        content: assistantMessage
          .trim()
          .slice(0, CONTEXT_CONFIG.MAX_MESSAGE_LENGTH),
      },
    ],
  };
};

export const compressMemory = async (
  memory,
  signal
) => {
  let { summary, messages } = memory;

  const shouldCompress =
    messages.length >= MEMORY_CONFIG.SUMMARY_TRIGGER ||
    countCharacters(messages) >
      CONTEXT_CONFIG.MAX_HISTORY_CHARACTERS;

  if (!shouldCompress) {
    return memory;
  }

  while (
    messages.length > MEMORY_CONFIG.RECENT_MESSAGE_LIMIT ||
    countCharacters(messages) >
      CONTEXT_CONFIG.MAX_HISTORY_CHARACTERS
  ) {
    signal?.throwIfAborted();

    const batch = [];

    let totalCharacters = 0;

    const removableCount = Math.max(
      2,
      messages.length - MEMORY_CONFIG.RECENT_MESSAGE_LIMIT
    );

    for (
      let i = 0;
      i < removableCount &&
      i + 1 < messages.length;
      i += 2
    ) {
      const pair = messages.slice(i, i + 2);

      const pairCharacters = countCharacters(pair);

      if (
        batch.length + pair.length >
          MEMORY_CONFIG.MAX_BATCH_MESSAGES ||
        totalCharacters + pairCharacters >
          MEMORY_CONFIG.MAX_BATCH_CHARACTERS
      ) {
        break;
      }

      batch.push(...pair);

      totalCharacters += pairCharacters;
    }

    if (!batch.length) {
      throw new Error("Unable to compress memory");
    }

    const updatedSummary = await summarizeMemory(
      batch,
      summary,
      signal
    );

    signal?.throwIfAborted();

    if (
      updatedSummary.length >
      MEMORY_CONFIG.MAX_SUMMARY_LENGTH
    ) {
      throw new Error("Memory summary is too long");
    }

    summary = updatedSummary;

    messages = messages.slice(batch.length);
  }

  return {
    summary,
    messages,
  };
};
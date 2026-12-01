import Conversation from "../conversations/conversation.model.js";
import Message from "../messages/message.model.js";

import { MEMORY_CONFIG } from "../../config/memory.config.js";
import { CONTEXT_CONFIG } from "../../config/context.config.js";

import { generateMemorySummary } from "./memory.service.js";

// Read complete conversation pairs in sequence order.
export const getCompletedPairs = async (
  userId,
  conversationId,
  afterSequence = 0,
  direction = 1,
  maxPairs = 10
) => {
  const pairs = [];

  const cursor = Message.find({
    userId,
    conversationId,
    sequence: { $gt: afterSequence },
    status: "completed",
  })
    .sort({ sequence: direction })
    .select("role content sequence")
    .lean()
    .cursor();

  let previous = null;

  try {
    for await (const current of cursor) {
      if (!previous) {
        previous = current;
        continue;
      }

      const userMessage =
        direction === 1 ? previous : current;

      const assistantMessage =
        direction === 1 ? current : previous;

      const isCompletePair =
        userMessage.role === "user" &&
        assistantMessage.role === "assistant" &&
        assistantMessage.sequence ===
          userMessage.sequence + 1;

      if (isCompletePair) {
        pairs.push({
          endSequence: assistantMessage.sequence,

          messages: [
            {
              role: "user",
              content: userMessage.content.slice(
                0,
                CONTEXT_CONFIG.MAX_MESSAGE_LENGTH
              ),
            },
            {
              role: "assistant",
              content: assistantMessage.content.slice(
                0,
                CONTEXT_CONFIG.MAX_MESSAGE_LENGTH
              ),
            },
          ],
        });

        previous = null;

        if (pairs.length >= maxPairs) {
          break;
        }
      } else {
        previous = current;
      }
    }
  } finally {
    await cursor.close();
  }

  return pairs;
};

// Compress older completed conversation messages.
export const compressConversationMemory = async (
  userId,
  conversationId
) => {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId,
  });

  if (!conversation) {
    const error = new Error("Conversation not found");
    error.statusCode = 404;
    throw error;
  }

  const previousSequence =
    conversation.summarizedThroughSequence || 0;

  const previousSummary =
    conversation.memorySummary || "";

  const recentPairs = await getCompletedPairs(
    userId,
    conversationId,
    previousSequence,
    -1,
    Math.ceil(MEMORY_CONFIG.SUMMARY_TRIGGER / 2)
  );

  const recentMessages = recentPairs.flatMap(
    (pair) => pair.messages
  );

  const totalCharacters = recentMessages.reduce(
    (total, message) => total + message.content.length,
    0
  );

  const shouldCompress =
    recentMessages.length >=
      MEMORY_CONFIG.SUMMARY_TRIGGER ||
    totalCharacters >
      CONTEXT_CONFIG.MAX_HISTORY_CHARACTERS;

  if (!shouldCompress) {
    return {
      compressed: false,
      summary: previousSummary,
      summarizedThroughSequence: previousSequence,
    };
  }

  // Determine which recent pairs must remain available.
  let retainedPairs = 0;
  let retainedCharacters = 0;

  for (const pair of recentPairs) {
    const pairCharacters = pair.messages.reduce(
      (total, message) =>
        total + message.content.length,
      0
    );

    if (
      (retainedPairs + 1) * 2 >
        MEMORY_CONFIG.RECENT_MESSAGE_LIMIT ||
      retainedCharacters + pairCharacters >
        CONTEXT_CONFIG.MAX_HISTORY_CHARACTERS
    ) {
      break;
    }

    retainedPairs++;
    retainedCharacters += pairCharacters;
  }

  if (retainedPairs === recentPairs.length) {
    return {
      compressed: false,
      summary: previousSummary,
      summarizedThroughSequence: previousSequence,
    };
  }

  const compressionBoundary =
    recentPairs[retainedPairs].endSequence;

  // Always process the oldest unsummarized pairs first.
  const oldestPairs = await getCompletedPairs(
    userId,
    conversationId,
    previousSequence,
    1,
    Math.floor(MEMORY_CONFIG.MAX_BATCH_MESSAGES / 2)
  );

  const batch = [];

  let batchCharacters = 0;
  let lastSequence = previousSequence;

  for (const pair of oldestPairs) {
    if (pair.endSequence > compressionBoundary) {
      break;
    }

    const pairCharacters = pair.messages.reduce(
      (total, message) =>
        total + message.content.length,
      0
    );

    if (
      batch.length + pair.messages.length >
        MEMORY_CONFIG.MAX_BATCH_MESSAGES ||
      batchCharacters + pairCharacters >
        MEMORY_CONFIG.MAX_BATCH_CHARACTERS
    ) {
      break;
    }

    batch.push(...pair.messages);

    batchCharacters += pairCharacters;
    lastSequence = pair.endSequence;
  }

  if (batch.length === 0) {
    return {
      compressed: false,
      summary: previousSummary,
      summarizedThroughSequence: previousSequence,
    };
  }

  // Generate the updated summary using Gemini.
  const updatedSummary = await generateMemorySummary(
    batch,
    previousSummary
  );

  // Update summary and sequence marker together.
  const result = await Conversation.updateOne(
    {
      _id: conversationId,
      userId,
      summarizedThroughSequence: previousSequence,
    },
    {
      $set: {
        memorySummary: updatedSummary,
        summarizedThroughSequence: lastSequence,
      },
    },
    {
      runValidators: true,
    }
  );

  if (result.matchedCount === 0) {
    throw new Error(
      "Conversation memory changed during compression"
    );
  }

  return {
    compressed: true,
    summary: updatedSummary,
    summarizedThroughSequence: lastSequence,
    compressedMessages: batch.length,
  };
};
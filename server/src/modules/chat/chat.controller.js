 import {
  generateReply,
  generateStreamingReply,
} from "./chat.service.js";
import { compressConversationMemory } from "../memory/persistentMemory.service.js";
import { SYSTEM_PROMPTS } from "../../prompts/system.prompts.js";
import { validateAISettings } from "../../utils/validateAISettings.js";
import { validateHistory } from "../../utils/validateHistory.js";
import { validateMemorySummary } from "../../utils/validateMemorySummary.js";
import { CONTEXT_CONFIG } from "../../config/context.config.js";

import { conversationIdSchema } from "../../schemas/conversation.schema.js";

import {
  verifyConversationOwnership,
  getConversationContext,
  saveMessage,
  updateMessageStatus,
} from "../messages/message.service.js";

import { acquireConversationLock } from "../../utils/conversationLock.js";

const MAX_RESPONSE_LENGTH = 100000;

// Validate incoming chat request
const validateChatRequest = (body) => {
  const {
    message,
    mode = "general",
    settings = {},
    history = [],
    summary = "",
    conversationId = null,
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

  if (
    conversationId !== null &&
    !conversationIdSchema.safeParse(conversationId).success
  ) {
    throw new Error("Invalid conversation ID");
  }

  return {
    message: message.trim(),
    mode,
    conversationId,
    settings: validateAISettings(settings),

    history: conversationId
      ? []
      : validateHistory(history),

    summary: conversationId
      ? ""
      : validateMemorySummary(summary),
  };
};

// Prepare AI context
 const prepareChatContext = async (userId, input) => {
  // Preserve compatibility with existing chat requests.
  if (!input.conversationId) {
    return {
      history: input.history,
      summary: input.summary,
      mode: input.mode,
    };
  }

  // Compress older messages before loading context.
  try {
    const memory = await compressConversationMemory(
      userId,
      input.conversationId
    );

    if (memory.compressed) {
      console.log("Conversation memory compressed", {
        conversationId: input.conversationId,
        compressedMessages: memory.compressedMessages,
        summarizedThroughSequence:
          memory.summarizedThroughSequence,
      });
    }
  } catch (error) {
    // Memory compression failure should not block chat.
    console.warn(
      "Memory compression skipped:",
      error.message
    );
  }

  const context = await getConversationContext(
    userId,
    input.conversationId
  );

  return {
    history: context.history,
    summary: context.summary,
    mode: context.conversation.mode,
  };
};

// Save user message
const persistUserMessage = async (userId, input) => {
  if (!input.conversationId) {
    return null;
  }

  return saveMessage(userId, input.conversationId, {
    role: "user",
    content: input.message,
    status: "completed",
  });
};

// Save assistant message
const persistAssistantMessage = async (
  userId,
  input,
  content,
  status = "completed"
) => {
  if (
    !input.conversationId ||
    typeof content !== "string" ||
    !content.trim()
  ) {
    return null;
  }

  return saveMessage(userId, input.conversationId, {
    role: "assistant",
    content: content.slice(0, MAX_RESPONSE_LENGTH),
    status,
  });
};

// Update user message status
const markUserMessage = async (
  userId,
  message,
  status
) => {
  if (!message) return;

  try {
    await updateMessageStatus(
      userId,
      message._id,
      status
    );
  } catch (error) {
    console.error(
      "Message status update failed:",
      error.message
    );
  }
};

// Handle chat errors
const handleChatError = (res, error) => {
  const statusCode = [404, 409].includes(error.statusCode)
    ? error.statusCode
    : 500;

  console.error("Chat error:", error.message);

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Failed to generate AI response"
        : error.message,
  });
};

// Normal AI response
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

  let releaseLock = null;
  let userMessage = null;

  try {
    if (input.conversationId) {
      await verifyConversationOwnership(
        req.user.id,
        input.conversationId
      );

      releaseLock = acquireConversationLock(
        input.conversationId.toLowerCase()
      );
    }

    const context = await prepareChatContext(
      req.user.id,
      input
    );

    userMessage = await persistUserMessage(
      req.user.id,
      input
    );

    const reply = await generateReply(
      input.message,
      context.mode,
      input.settings,
      context.history,
      context.summary
    );

    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("Empty AI response");
    }

    if (reply.length > MAX_RESPONSE_LENGTH) {
      throw new Error("AI response is too long");
    }

    const assistantMessage =
      await persistAssistantMessage(
        req.user.id,
        input,
        reply
      );

    return res.status(200).json({
      success: true,
      mode: context.mode,
      settings: input.settings,
      conversationId: input.conversationId,
      userMessageId: userMessage?._id || null,
      assistantMessageId: assistantMessage?._id || null,
      reply,
    });
  } catch (error) {
    await markUserMessage(
      req.user.id,
      userMessage,
      "failed"
    );

    return handleChatError(res, error);
  } finally {
    releaseLock?.();
  }
};

// Streaming AI response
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
  let releaseLock = null;
  let userMessage = null;
  let assistantMessage = null;
  let fullReply = "";

  res.on("close", () => {
    if (!res.writableEnded) {
      disconnected = true;
    }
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
    if (input.conversationId) {
      await verifyConversationOwnership(
        req.user.id,
        input.conversationId
      );

      releaseLock = acquireConversationLock(
        input.conversationId.toLowerCase()
      );
    }

    const context = await prepareChatContext(
      req.user.id,
      input
    );

    if (disconnected) return;

    userMessage = await persistUserMessage(
      req.user.id,
      input
    );

    if (disconnected) {
      await markUserMessage(
        req.user.id,
        userMessage,
        "stopped"
      );

      return;
    }

    const stream = await generateStreamingReply(
      input.message,
      context.mode,
      input.settings,
      context.history,
      context.summary
    );

    if (!disconnected) {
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
    }

    for await (const chunk of stream) {
      if (disconnected) break;

      const text = chunk.text;

      if (text) {
        if (
          fullReply.length + text.length >
          MAX_RESPONSE_LENGTH
        ) {
          throw new Error("AI response is too long");
        }

        fullReply += text;

        writeChunk({
          type: "delta",
          text,
        });
      }
    }

    if (disconnected) {
      await markUserMessage(
        req.user.id,
        userMessage,
        "stopped"
      );

      await persistAssistantMessage(
        req.user.id,
        input,
        fullReply,
        "stopped"
      );

      return;
    }

    if (!fullReply.trim()) {
      throw new Error("Empty AI response");
    }

    assistantMessage = await persistAssistantMessage(
      req.user.id,
      input,
      fullReply,
      "completed"
    );

    writeChunk({
      type: "done",
      conversationId: input.conversationId,
      userMessageId: userMessage?._id || null,
      assistantMessageId: assistantMessage?._id || null,
    });

    res.end();
  } catch (error) {
    console.error("Streaming error:", error.message);

    const status = disconnected
      ? "stopped"
      : "failed";

    await markUserMessage(
      req.user.id,
      userMessage,
      status
    );

    if (
      userMessage &&
      !assistantMessage &&
      fullReply.trim()
    ) {
      try {
        await persistAssistantMessage(
          req.user.id,
          input,
          fullReply,
          status
        );
      } catch (saveError) {
        console.error(
          "Partial response save failed:",
          saveError.message
        );
      }
    }

    if (disconnected || res.destroyed) return;

    if (!res.headersSent) {
      return handleChatError(res, error);
    }

    writeChunk({
      type: "error",
      message: "Failed to generate AI response",
    });

    res.end();
  } finally {
    releaseLock?.();
  }
};
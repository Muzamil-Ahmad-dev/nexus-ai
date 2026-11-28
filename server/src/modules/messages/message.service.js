import Conversation from "../conversations/conversation.model.js";
import Message from "./message.model.js";
import { getCompletedPairs } from "../memory/persistentMemory.service.js";
import { CONTEXT_CONFIG } from "../../config/context.config.js";

import { validateHistory } from "../../utils/validateHistory.js";

const createServiceError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const verifyConversationOwnership = async (
  userId,
  conversationId
) => {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId,
  });

  if (!conversation) {
    throw createServiceError(
      "Conversation not found",
      404
    );
  }

  return conversation;
};

export const saveMessage = async (
  userId,
  conversationId,
  data
) => {
  const conversation = await Conversation.findOneAndUpdate(
    {
      _id: conversationId,
      userId,
    },
    {
      $inc: {
        nextSequence: 1,
      },
    },
    {
      returnDocument: "after",
    }
  );

  if (!conversation) {
    throw createServiceError(
      "Conversation not found",
      404
    );
  }

  const message = await Message.create({
    userId,
    conversationId,
    role: data.role,
    content: data.content,
    sequence: conversation.nextSequence,
    status: data.status || "completed",
  });

  const result = await Conversation.updateOne(
    {
      _id: conversationId,
      userId,
    },
    {
      $inc: {
        messageCount: 1,
      },

      $max: {
        lastMessageAt: message.createdAt,
      },
    }
  );

  if (result.matchedCount === 0) {
    await Message.deleteOne({
      _id: message._id,
      userId,
    });

    throw createServiceError(
      "Conversation no longer exists",
      404
    );
  }

  return message;
};

export const updateMessageStatus = async (
  userId,
  messageId,
  status
) => {
  return Message.findOneAndUpdate(
    {
      _id: messageId,
      userId,
    },
    {
      $set: {
        status,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );
};

export const getMessages = async (
  userId,
  conversationId,
  page = 1,
  limit = 50
) => {
  await verifyConversationOwnership(
    userId,
    conversationId
  );

  const filter = {
    userId,
    conversationId,
  };

  const skip = (page - 1) * limit;

  const [messages, total] = await Promise.all([
    Message.find(filter)
      .sort({ sequence: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Message.countDocuments(filter),
  ]);

  return {
    messages: messages.reverse(),

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
    },
  };
};

 export const getConversationContext = async (
  userId,
  conversationId
) => {
  const conversation = await verifyConversationOwnership(
    userId,
    conversationId
  );

  const pairs = await getCompletedPairs(
    userId,
    conversationId,
    conversation.summarizedThroughSequence || 0,
    -1,
    Math.floor(CONTEXT_CONFIG.MAX_HISTORY_MESSAGES / 2)
  );

  const history = pairs
    .reverse()
    .flatMap((pair) => pair.messages);

  // Remove oldest complete pairs when the context
  // exceeds the configured character limit.
  while (
    history.reduce(
      (total, message) => total + message.content.length,
      0
    ) > CONTEXT_CONFIG.MAX_HISTORY_CHARACTERS
  ) {
    history.splice(0, 2);
  }

  return {
    conversation,
    history: validateHistory(history),
    summary: conversation.memorySummary || "",
  };
};
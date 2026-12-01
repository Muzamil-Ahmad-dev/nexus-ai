import Conversation from "./conversation.model.js";
import Message from "../messages/message.model.js";
import { acquireConversationLock } from "../../utils/conversationLock.js";
const createServiceError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const createConversation = async (userId, data) => {
  const conversation = await Conversation.create({
    userId,
    title: data.title,
    mode: data.mode,
  });

  return conversation;
};

export const getConversations = async (
  userId,
  page = 1,
  limit = 20
) => {
  const skip = (page - 1) * limit;

  const filter = { userId };

  const [conversations, total] = await Promise.all([
    Conversation.find(filter)
      .select("-memorySummary -summarizedThroughSequence")
      .sort({ updatedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Conversation.countDocuments(filter),
  ]);

  return {
    conversations,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
    },
  };
};

export const getConversationById = async (
  userId,
  conversationId
) => {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId,
  }).lean();

  if (!conversation) {
    throw createServiceError(
      "Conversation not found",
      404
    );
  }

  return conversation;
};

export const updateConversation = async (
  userId,
  conversationId,
  data
) => {
  const updates = {};

  if (data.title !== undefined) {
    updates.title = data.title;
  }

  if (data.mode !== undefined) {
    updates.mode = data.mode;
  }

  const conversation = await Conversation.findOneAndUpdate(
    {
      _id: conversationId,
      userId,
    },
    {
      $set: updates,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!conversation) {
    throw createServiceError(
      "Conversation not found",
      404
    );
  }

  return conversation;
};

 export const deleteConversation = async (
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

  const releaseLock = acquireConversationLock(
    conversationId
  );

  try {
    await Message.deleteMany({
      conversationId,
      userId,
    });

    await Conversation.deleteOne({
      _id: conversationId,
      userId,
    });

    return {
      id: conversationId,
    };
  } finally {
    releaseLock();
  }
};
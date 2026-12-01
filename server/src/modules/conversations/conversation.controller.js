 import {
  createConversationSchema,
  updateConversationSchema,
  conversationIdSchema,
  conversationQuerySchema,
  messageQuerySchema,
} from "../../schemas/conversation.schema.js";

import {
  createConversation,
  getConversations,
  getConversationById,
  updateConversation,
  deleteConversation,
} from "./conversation.service.js";

import { getMessages } from "../messages/message.service.js";

// Handle Zod validation errors
const handleValidationError = (res, error) => {
  return res.status(400).json({
    success: false,
    message: "Validation failed",

    errors: error.issues.map((issue) => ({
      field: issue.path.join(".") || "request",
      message: issue.message,
    })),
  });
};

// Handle service and server errors
const handleError = (res, error) => {
  const statusCode = [400, 404, 409].includes(
    error.statusCode
  )
    ? error.statusCode
    : 500;

  if (statusCode === 500) {
    console.error("Conversation error:", error.message);
  }

  return res.status(statusCode).json({
    success: false,

    message:
      statusCode === 500
        ? "Something went wrong"
        : error.message,
  });
};

// Create conversation
export const create = async (req, res) => {
  try {
    const result = createConversationSchema.safeParse(
      req.body
    );

    if (!result.success) {
      return handleValidationError(res, result.error);
    }

    const conversation = await createConversation(
      req.user.id,
      result.data
    );

    return res.status(201).json({
      success: true,
      message: "Conversation created successfully",
      conversation,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Get all conversations
export const getAll = async (req, res) => {
  try {
    const result = conversationQuerySchema.safeParse(
      req.query
    );

    if (!result.success) {
      return handleValidationError(res, result.error);
    }

    const { page, limit } = result.data;

    const data = await getConversations(
      req.user.id,
      page,
      limit
    );

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Get single conversation
export const getById = async (req, res) => {
  try {
    const result = conversationIdSchema.safeParse(
      req.params.id
    );

    if (!result.success) {
      return handleValidationError(res, result.error);
    }

    const conversation = await getConversationById(
      req.user.id,
      result.data
    );

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Update conversation
export const update = async (req, res) => {
  try {
    const idResult = conversationIdSchema.safeParse(
      req.params.id
    );

    if (!idResult.success) {
      return handleValidationError(res, idResult.error);
    }

    const bodyResult = updateConversationSchema.safeParse(
      req.body
    );

    if (!bodyResult.success) {
      return handleValidationError(res, bodyResult.error);
    }

    const conversation = await updateConversation(
      req.user.id,
      idResult.data,
      bodyResult.data
    );

    return res.status(200).json({
      success: true,
      message: "Conversation updated successfully",
      conversation,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Delete conversation
export const remove = async (req, res) => {
  try {
    const result = conversationIdSchema.safeParse(
      req.params.id
    );

    if (!result.success) {
      return handleValidationError(res, result.error);
    }

    const data = await deleteConversation(
      req.user.id,
      result.data
    );

    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
      ...data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Get saved conversation messages
export const getConversationMessages = async (
  req,
  res
) => {
  try {
    const idResult = conversationIdSchema.safeParse(
      req.params.id
    );

    if (!idResult.success) {
      return handleValidationError(
        res,
        idResult.error
      );
    }

    const queryResult = messageQuerySchema.safeParse(
      req.query
    );

    if (!queryResult.success) {
      return handleValidationError(
        res,
        queryResult.error
      );
    }

    const { page, limit } = queryResult.data;

    const data = await getMessages(
      req.user.id,
      idResult.data,
      page,
      limit
    );

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
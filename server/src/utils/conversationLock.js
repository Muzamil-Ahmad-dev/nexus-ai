 const activeConversations = new Set();

export const acquireConversationLock = (
  conversationId
) => {
  const key = String(conversationId).toLowerCase();

  if (activeConversations.has(key)) {
    const error = new Error(
      "Conversation is currently busy"
    );

    error.statusCode = 409;

    throw error;
  }

  activeConversations.add(key);

  return () => {
    activeConversations.delete(key);
  };
};
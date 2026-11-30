import { apiRequest } from "../../../services/apiClient.js";

export const createConversation = (
  { title = "New Conversation", mode = "general" } = {},
  signal
) => {
  return apiRequest("/conversations", {
    method: "POST",
    body: { title, mode },
    signal,
  });
};

export const getConversations = (
  page = 1,
  limit = 20,
  signal
) => {
  const query = new URLSearchParams({ page, limit });

  return apiRequest(`/conversations?${query}`, {
    method: "GET",
    signal,
  });
};

export const getConversationById = (
  conversationId,
  signal
) => {
  return apiRequest(
    `/conversations/${encodeURIComponent(conversationId)}`,
    {
      method: "GET",
      signal,
    }
  );
};

export const updateConversation = (
  conversationId,
  updates,
  signal
) => {
  return apiRequest(
    `/conversations/${encodeURIComponent(conversationId)}`,
    {
      method: "PATCH",
      body: updates,
      signal,
    }
  );
};

export const deleteConversation = (
  conversationId,
  signal
) => {
  return apiRequest(
    `/conversations/${encodeURIComponent(conversationId)}`,
    {
      method: "DELETE",
      signal,
    }
  );
};

export const getConversationMessages = (
  conversationId,
  page = 1,
  limit = 50,
  signal
) => {
  const query = new URLSearchParams({ page, limit });

  return apiRequest(
    `/conversations/${encodeURIComponent(conversationId)}/messages?${query}`,
    {
      method: "GET",
      signal,
    }
  );
};

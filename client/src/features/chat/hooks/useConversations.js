import { useState, useEffect, useRef, useCallback } from "react";

import {
  createConversation,
  getConversations,
  getConversationById,
  getConversationMessages,
  updateConversation,
  deleteConversation,
} from "../services/conversationApi.js";

const CONVERSATION_LIMIT = 20;
const MESSAGE_LIMIT = 50;

export default function useConversations() {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [listLoading, setListLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [listError, setListError] = useState("");
  const [error, setError] = useState("");

  const [conversationPage, setConversationPage] = useState(1);
  const [messagePage, setMessagePage] = useState(1);

  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);

  const operationRef = useRef(null);

  const fetchList = useCallback(async (page = 1, signal) => {
    const data = await getConversations(
      page,
      CONVERSATION_LIMIT,
      signal
    );

    signal?.throwIfAborted();

    setConversations((previous) => {
      if (page === 1) return data.conversations;

      const merged = new Map(
        previous.map((item) => [item._id, item])
      );

      data.conversations.forEach((item) => {
        merged.set(item._id, item);
      });

      return [...merged.values()];
    });

    setConversationPage(page);
    setHasMoreConversations(data.pagination.hasNextPage);

    return data.conversations;
  }, []);

  const fetchConversation = useCallback(async (id, signal) => {
    const [detail, history] = await Promise.all([
      getConversationById(id, signal),
      getConversationMessages(id, 1, MESSAGE_LIMIT, signal),
    ]);

    signal?.throwIfAborted();

    setActiveConversation(detail.conversation);
    setMessages(history.messages);
    setMessagePage(1);
    setHasMoreMessages(history.pagination.hasNextPage);

    return detail.conversation;
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const initialize = async () => {
      setListLoading(true);
      setListError("");

      try {
        const items = await fetchList(1, controller.signal);

        if (items.length > 0) {
          await fetchConversation(
            items[0]._id,
            controller.signal
          );
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setListError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setListLoading(false);
        }
      }
    };

    initialize();

    return () => {
      controller.abort();
      operationRef.current?.abort();
    };
  }, [fetchList, fetchConversation]);

  const runOperation = async (operation) => {
    if (operationRef.current || listLoading) return null;

    const controller = new AbortController();

    operationRef.current = controller;
    setBusy(true);
    setError("");

    try {
      return await operation(controller.signal);
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.message);
      }

      return null;
    } finally {
      if (operationRef.current === controller) {
        operationRef.current = null;

        if (!controller.signal.aborted) {
          setBusy(false);
        }
      }
    }
  };

  const refreshConversations = () =>
    runOperation(async (signal) => {
      setListError("");
      return fetchList(1, signal);
    });

  const loadMoreConversations = () => {
    if (!hasMoreConversations) return;

    return runOperation((signal) =>
      fetchList(conversationPage + 1, signal)
    );
  };

  const selectConversation = (id) =>
    runOperation((signal) =>
      fetchConversation(id, signal)
    );

  const startNewConversation = (
    mode = "general",
    title = "New Conversation"
  ) =>
    runOperation(async (signal) => {
      const data = await createConversation(
        { title, mode },
        signal
      );

      signal.throwIfAborted();

      setActiveConversation(data.conversation);
      setMessages([]);
      setMessagePage(1);
      setHasMoreMessages(false);

      setConversations((previous) => [
        data.conversation,
        ...previous.filter(
          (item) => item._id !== data.conversation._id
        ),
      ]);

      try {
        await fetchList(1, signal);
      } catch (err) {
        if (!signal.aborted) setListError(err.message);
      }

      return data.conversation;
    });

  const editConversation = (id, updates) =>
    runOperation(async (signal) => {
      const data = await updateConversation(
        id,
        updates,
        signal
      );

      signal.throwIfAborted();

      setActiveConversation((previous) =>
        previous?._id === id
          ? data.conversation
          : previous
      );

      setConversations((previous) => [
        data.conversation,
        ...previous.filter((item) => item._id !== id),
      ]);

      try {
        await fetchList(1, signal);
      } catch (err) {
        if (!signal.aborted) setListError(err.message);
      }

      return data.conversation;
    });

  const removeConversation = (id) =>
    runOperation(async (signal) => {
      await deleteConversation(id, signal);

      signal.throwIfAborted();

      setConversations((previous) =>
        previous.filter((item) => item._id !== id)
      );

      const wasActive = activeConversation?._id === id;

      if (wasActive) {
        setActiveConversation(null);
        setMessages([]);
        setMessagePage(1);
        setHasMoreMessages(false);
      }

      const items = await fetchList(1, signal);

      if (wasActive && items.length > 0) {
        await fetchConversation(items[0]._id, signal);
      }

      return true;
    });

  const loadOlderMessages = () => {
    if (!activeConversation || !hasMoreMessages) return;

    return runOperation(async (signal) => {
      const nextPage = messagePage + 1;

      const data = await getConversationMessages(
        activeConversation._id,
        nextPage,
        MESSAGE_LIMIT,
        signal
      );

      signal.throwIfAborted();

      setMessages((previous) => {
        const merged = new Map();

        [...data.messages, ...previous].forEach((item) => {
          merged.set(item._id, item);
        });

        return [...merged.values()].sort(
          (a, b) => a.sequence - b.sequence
        );
      });

      setMessagePage(nextPage);
      setHasMoreMessages(data.pagination.hasNextPage);

      return data.messages;
    });
  };

  const refreshActiveConversation = () => {
    if (!activeConversation) return;

    return selectConversation(activeConversation._id);
  };

  return {
    conversations,
    activeConversation,
    messages,
    setMessages,

    listLoading,
    busy,
    listError,
    error,
    setError,

    hasMoreConversations,
    hasMoreMessages,

    refreshConversations,
    loadMoreConversations,
    selectConversation,
    startNewConversation,
    editConversation,
    removeConversation,
    loadOlderMessages,
    refreshActiveConversation,
  };
}

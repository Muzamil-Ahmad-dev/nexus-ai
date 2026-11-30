import { useState, useEffect, useRef } from "react";

import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import ModeSelector from "./ModeSelector";
import SettingsAI from "./SettingsAI";
import ConversationSidebar from "./ConversationSidebar";

import useConversations from "../hooks/useConversations";
import { streamMessage } from "../services/chatApi";

import { DEFAULT_AI_SETTINGS } from "../../../config/ai.config";
import { CONTEXT_CONFIG } from "../../../config/context.config";

export default function ChatWindow() {
  const {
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
  } = useConversations();

  const [loading, setLoading] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [draftMode, setDraftMode] = useState("general");

  const [settings, setSettings] = useState({
    ...DEFAULT_AI_SETTINGS,
  });

  const [showSettings, setShowSettings] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const bottomRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const abortControllerRef = useRef(null);
  const mountedRef = useRef(true);
  const loadingOlderRef = useRef(false);

  const mode = activeConversation?.mode || draftMode;
  const disabled = loading || busy || listLoading;

  useEffect(() => {
    if (!loadingOlderRef.current) {
      bottomRef.current?.scrollIntoView({
        behavior: loading ? "instant" : "smooth",
      });
    }
  }, [messages, loading]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleSend = async (message) => {
    if (disabled || abortControllerRef.current) return;

    const text = message.trim();

    if (!text) return;

    if (text.length > CONTEXT_CONFIG.MAX_MESSAGE_LENGTH) {
      setError("Message is too long");
      return;
    }

    setError("");
    setStopped(false);
    setLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let conversation = activeConversation;

    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();

    let streamError = "";
    let wasStopped = false;
    let streamStarted = false;

    try {
      if (!conversation) {
        conversation = await startNewConversation(
          mode,
          text.slice(0, 60)
        );
      }

      controller.signal.throwIfAborted();

      if (!conversation) {
        throw new Error("Unable to create conversation");
      }

      if (
        conversation.messageCount === 0 &&
        conversation.title === "New Conversation"
      ) {
        const updated = await editConversation(
          conversation._id,
          { title: text.slice(0, 60) }
        );

        if (updated) conversation = updated;
      }

      controller.signal.throwIfAborted();

      setMessages((previous) => [
        ...previous,
        {
          _id: userId,
          role: "user",
          content: text,
          status: "completed",
        },
        {
          _id: assistantId,
          role: "assistant",
          content: "",
          status: "completed",
        },
      ]);

      streamStarted = true;

      const completion = await streamMessage(
        text,
        conversation.mode,
        settings,

        (chunk) => {
          if (controller.signal.aborted) return;

          setMessages((previous) =>
            previous.map((item) =>
              item._id === assistantId
                ? {
                    ...item,
                    content: item.content + chunk,
                  }
                : item
            )
          );
        },

        controller.signal,
        [],
        "",
        conversation._id
      );

      controller.signal.throwIfAborted();

      if (
        !completion.userMessageId ||
        !completion.assistantMessageId
      ) {
        throw new Error("Message persistence was not confirmed");
      }

      setMessages((previous) =>
        previous.map((item) => {
          if (item._id === userId) {
            return {
              ...item,
              _id: completion.userMessageId,
            };
          }

          if (item._id === assistantId) {
            return {
              ...item,
              _id: completion.assistantMessageId,
            };
          }

          return item;
        })
      );
    } catch (err) {
      if (
        err.name === "AbortError" ||
        controller.signal.aborted
      ) {
        wasStopped = true;
      } else {
        streamError = err.message;
      }
    } finally {
      if (mountedRef.current) {
        setMessages((previous) =>
          previous.filter(
            (item) =>
              item._id !== assistantId || item.content
          )
        );

        if (conversation && streamStarted) {
          if (wasStopped) {
            await new Promise((resolve) =>
              setTimeout(resolve, 800)
            );
          }

          if (mountedRef.current) {
            await selectConversation(conversation._id);
          }

          if (mountedRef.current) {
            await refreshConversations();
          }
        }

        if (mountedRef.current) {
          setStopped(wasStopped);

          if (streamError) {
            setError(streamError);
          }

          setLoading(false);
        }
      }

      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleNewChat = async () => {
    if (disabled || abortControllerRef.current) return;

    const conversation = await startNewConversation(mode);

    if (conversation) {
      setStopped(false);
      setShowMemory(false);
      setSidebarOpen(false);
    }
  };

  const handleSelect = async (id) => {
    if (disabled || abortControllerRef.current) return;

    const conversation = await selectConversation(id);

    if (conversation) {
      setStopped(false);
      setSidebarOpen(false);
    }
  };

  const handleModeChange = async (nextMode) => {
    if (disabled || nextMode === mode) return;

    if (!activeConversation) {
      setDraftMode(nextMode);
      return;
    }

    await editConversation(
      activeConversation._id,
      { mode: nextMode }
    );
  };

  const handleRename = async (conversation) => {
    if (disabled) return;

    const title = window.prompt(
      "Rename conversation",
      conversation.title
    );

    if (title === null) return;

    const value = title.trim();

    if (!value || value.length > 200) {
      setError("Title must contain 1 to 200 characters");
      return;
    }

    await editConversation(
      conversation._id,
      { title: value }
    );
  };

  const handleDelete = async (conversation) => {
    if (disabled) return;

    const confirmed = window.confirm(
      `Delete "${conversation.title}" and all its messages?`
    );

    if (!confirmed) return;

    await removeConversation(conversation._id);
    setStopped(false);
  };

  const handleLoadOlder = async () => {
    if (disabled) return;

    const container = scrollContainerRef.current;

    if (!container) return;

    const previousHeight = container.scrollHeight;
    const previousTop = container.scrollTop;

    loadingOlderRef.current = true;

    try {
      await loadOlderMessages();
    } finally {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (scrollContainerRef.current === container) {
            container.scrollTop =
              previousTop +
              container.scrollHeight -
              previousHeight;
          }

          loadingOlderRef.current = false;
        });
      });
    }
  };
  const handleRefresh = async () => {
    if (disabled) return;

    if (activeConversation) {
      await selectConversation(activeConversation._id);
    }

    await refreshConversations();
  };

  return (
    <div className="relative flex h-full min-h-0 overflow-hidden bg-slate-950 text-white">

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close conversation sidebar"
          onClick={() => setSidebarOpen(false)}
          className="absolute inset-0 z-20 bg-black/60 lg:hidden"
        />
      )}

      <div
        className={`absolute inset-y-0 left-0 z-30 w-72 max-w-[85%] shrink-0 lg:static lg:block ${
          sidebarOpen ? "block" : "hidden"
        }`}
      >
        <ConversationSidebar
          conversations={conversations}
          activeConversationId={activeConversation?._id}
          loading={listLoading}
          disabled={disabled}
          error={listError}
          hasNextPage={hasMoreConversations}
          onNewChat={handleNewChat}
          onSelect={handleSelect}
          onRename={handleRename}
          onDelete={handleDelete}
          onLoadMore={loadMoreConversations}
          onRefresh={handleRefresh}
          onClose={() => setSidebarOpen(false)}
        />
      </div>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">

        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-4">

          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg bg-slate-800 px-3 py-2 text-sm lg:hidden"
            >
              History
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-indigo-400">
                {activeConversation?.title || "Nexus AI"}
              </h1>

              <p className="text-xs text-slate-400">
                Database-powered AI Assistant
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-expanded={showMemory}
              onClick={() => setShowMemory((prev) => !prev)}
              className={`rounded-lg px-4 py-2 text-sm ${
                showMemory ? "bg-indigo-600" : "bg-slate-800"
              }`}
            >
              Memory
            </button>

            <button
              type="button"
              aria-expanded={showSettings}
              onClick={() => setShowSettings((prev) => !prev)}
              className={`rounded-lg px-4 py-2 text-sm ${
                showSettings ? "bg-indigo-600" : "bg-slate-800"
              }`}
            >
              Settings
            </button>
          </div>
        </header>

        <ModeSelector
          mode={mode}
          onModeChange={handleModeChange}
          loading={disabled}
        />

        {showSettings && (
          <SettingsAI
            settings={settings}
            onSettingsChange={setSettings}
            loading={disabled}
          />
        )}

        {showMemory && (
          <section className="max-h-60 shrink-0 overflow-y-auto border-b border-slate-800 bg-slate-900 p-4">
            <h2 className="mb-3 font-semibold text-indigo-400">
              Persistent Conversation Memory
            </h2>

            <div className="mb-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-800 p-3">
                <p className="text-xs text-slate-400">
                  Saved Messages
                </p>

                <p className="text-xl font-bold">
                  {activeConversation?.messageCount ?? 0}
                </p>
              </div>

              <div className="rounded-xl bg-slate-800 p-3">
                <p className="text-xs text-slate-400">
                  Summary Memory
                </p>

                <p className="font-semibold text-indigo-400">
                  {activeConversation?.memorySummary
                    ? "Active"
                    : "Not generated"}
                </p>
              </div>
            </div>

            <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-800 p-3 text-sm text-slate-300">
              {activeConversation?.memorySummary ||
                "Older conversation memory will be summarized by the server when needed."}
            </p>
          </section>
        )}

        <main ref={scrollContainerRef} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-3xl space-y-4">

            {hasMoreMessages && (
              <div className="text-center">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleLoadOlder}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-sm disabled:opacity-50"
                >
                  Load older messages
                </button>
              </div>
            )}

            {listLoading && (
              <p className="py-12 text-center text-slate-400">
                Loading saved conversations...
              </p>
            )}

            {!listLoading && messages.length === 0 && (
              <div className="py-20 text-center">
                <h2 className="text-3xl font-bold">
                  {mode === "coding"
                    ? "Coding Assistant"
                    : mode === "writing"
                    ? "Writing Assistant"
                    : "Welcome to Nexus AI"}
                </h2>

                <p className="mt-3 text-slate-400">
                  How can I help you today?
                </p>
              </div>
            )}

            {messages.map((message) =>
              message.content ? (
                <div key={message._id}>
                  <ChatMessage
                    role={message.role}
                    content={message.content}
                  />

                  {message.status &&
                    message.status !== "completed" && (
                      <p className="mt-1 text-xs capitalize text-slate-500">
                        {message.status}
                      </p>
                    )}
                </div>
              ) : null
            )}

            {loading && (
              <p className="animate-pulse text-sm text-indigo-400">
                Nexus AI is generating...
              </p>
            )}

            {busy && !loading && (
              <p className="text-sm text-slate-400">
                Updating conversation...
              </p>
            )}

            {stopped && (
              <p className="text-sm text-slate-400">
                Response stopped. Refresh history if needed.
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-950 p-3 text-sm text-red-400"
              >
                {error}
              </p>
            )}

            <div ref={bottomRef} />
          </div>
        </main>

        <div className="mx-auto w-full max-w-3xl shrink-0">
          <ChatInput
            key={activeConversation?._id || "new-chat"}
            onSend={handleSend}
            loading={loading}
            disabled={busy || listLoading}
            onStop={handleStop}
          />
        </div>

      </section>
    </div>
  );
}

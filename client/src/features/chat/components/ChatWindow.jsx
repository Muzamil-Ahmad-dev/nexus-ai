 import { useState, useEffect, useRef } from "react";

import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import ModeSelector from "./ModeSelector";
import AISettings from "./aiSettings";

import { streamMessage } from "../services/chatApi";

import { prepareHistory } from "../utils/prepareHistory";

import { DEFAULT_AI_SETTINGS } from "../../../config/ai.config";

import { CONTEXT_CONFIG } from "../../../config/context.config";

export default function ChatWindow() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("general");

  const [settings, setSettings] = useState({
    ...DEFAULT_AI_SETTINGS,
  });

  const [showSettings, setShowSettings] = useState(false);
  const [stopped, setStopped] = useState(false);

  const bottomRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Auto scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: loading ? "instant" : "smooth",
    });
  }, [messages, loading]);

  // Cleanup request on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleSend = async (message) => {
    if (abortControllerRef.current) return;

    if (message.length > CONTEXT_CONFIG.MAX_MESSAGE_LENGTH) {
      setError("Message is too long");
      return;
    }

    // Prepare previous conversation before adding new message
    const history = prepareHistory(messages);

    setError("");
    setStopped(false);
    setLoading(true);

    const controller = new AbortController();

    abortControllerRef.current = controller;

    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();

    setMessages((prev) => [
      ...prev,
      {
        id: userId,
        role: "user",
        content: message,
      },
      {
        id: assistantId,
        role: "assistant",
        content: "",
      },
    ]);

    try {
      await streamMessage(
        message,
        mode,
        settings,

        (chunk) => {
          if (controller.signal.aborted) return;

          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantId
                ? {
                    ...item,
                    content: item.content + chunk,
                  }
                : item
            )
          );
        },

        controller.signal,

        // Previous conversation context
        history
      );
    } catch (error) {
      if (
        error.name === "AbortError" ||
        controller.signal.aborted
      ) {
        setStopped(true);
      } else {
        setError(error.message);
      }
    } finally {
      setMessages((prev) =>
        prev.filter(
          (item) =>
            item.id !== assistantId || item.content
        )
      );

      setLoading(false);

      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleNewChat = () => {
    if (abortControllerRef.current) return;

    setMessages([]);
    setError("");
    setStopped(false);
  };

  return (
    <div className="flex h-dvh flex-col bg-slate-950 text-white">

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-2xl font-bold text-indigo-400">
            Nexus AI
          </h1>

          <p className="text-xs text-slate-400">
            Context-aware AI Assistant
          </p>
        </div>

        <div className="flex gap-2">
          <button
            aria-expanded={showSettings}
            onClick={() =>
              setShowSettings((prev) => !prev)
            }
            className={`rounded-lg px-4 py-2 ${
              showSettings
                ? "bg-indigo-600"
                : "bg-slate-800 hover:bg-slate-700"
            }`}
          >
            Settings
          </button>

          <button
            disabled={loading}
            onClick={handleNewChat}
            className="rounded-lg bg-slate-800 px-4 py-2 hover:bg-slate-700 disabled:opacity-50"
          >
            + New Chat
          </button>
        </div>
      </header>

      {/* Assistant modes */}
      <ModeSelector
        mode={mode}
        onModeChange={setMode}
        loading={loading}
      />

      {/* AI settings */}
      {showSettings && (
        <AISettings
          settings={settings}
          onSettingsChange={setSettings}
          loading={loading}
        />
      )}

      {/* Conversation information */}
      {messages.length > 0 && (
        <div className="border-b border-slate-800 px-6 py-2 text-center text-xs text-slate-400">
          Conversation context enabled
          {" • "}
          {prepareHistory(messages).length} context messages
        </div>
      )}

      {/* Chat messages */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-3xl space-y-4">

          {messages.length === 0 && (
            <div className="py-24 text-center">
              <h2 className="text-4xl font-bold">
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

          {messages.map((message) => (
            message.content && (
              <ChatMessage
                key={message.id}
                role={message.role}
                content={message.content}
              />
            )
          ))}

          {loading && (
            <p className="animate-pulse text-sm text-indigo-400">
              {messages.at(-1)?.content
                ? "Generating response..."
                : "Nexus AI is thinking..."}
            </p>
          )}

          {stopped && (
            <p className="text-sm text-slate-400">
              Response stopped.
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-950 p-3 text-red-400"
            >
              {error}
            </p>
          )}

          <div ref={bottomRef} />
        </div>
      </main>

      {/* Chat input */}
      <div className="mx-auto w-full max-w-3xl">
        <ChatInput
          onSend={handleSend}
          loading={loading}
          onStop={handleStop}
        />
      </div>
    </div>
  );
}
 import { useState, useEffect, useRef } from "react";

import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import ModeSelector from "./ModeSelector";
import AISettings from "./aiSettings";

import { streamMessage } from "../services/chatApi";

import {
  createEmptyMemory,
  addCompletedTurn,
  compressMemory,
} from "../utils/memoryManager";

import { DEFAULT_AI_SETTINGS } from "../../../config/ai.config";
import { CONTEXT_CONFIG } from "../../../config/context.config";

export default function ChatWindow() {
  const [messages, setMessages] = useState([]);
  const [memory, setMemory] = useState(createEmptyMemory);

  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("general");

  const [settings, setSettings] = useState({
    ...DEFAULT_AI_SETTINGS,
  });

  const [showSettings, setShowSettings] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [stopped, setStopped] = useState(false);

  const bottomRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: loading ? "instant" : "smooth",
    });
  }, [messages, loading]);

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

    setError("");
    setStopped(false);
    setLoading(true);

    const controller = new AbortController();

    abortControllerRef.current = controller;

    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();

    let assistantResponse = "";
    let currentMemory = memory;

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
      // Step 1: Compress older conversation
      setCompressing(true);

      currentMemory = await compressMemory(
        currentMemory,
        controller.signal
      );

      controller.signal.throwIfAborted();

      setMemory(currentMemory);
      setCompressing(false);

      // Step 2: Generate streaming response
      await streamMessage(
        message,
        mode,
        settings,

        (chunk) => {
          if (controller.signal.aborted) return;

          assistantResponse += chunk;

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
        currentMemory.messages,
        currentMemory.summary
      );

      controller.signal.throwIfAborted();

      // Step 3: Save only successful conversation turns
      if (!assistantResponse.trim()) {
        throw new Error("AI returned an empty response");
      }

      const updatedMemory = addCompletedTurn(
        currentMemory,
        message,
        assistantResponse
      );

      setMemory(updatedMemory);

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
      setCompressing(false);

      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleNewChat = () => {
    if (abortControllerRef.current) return;

    setMessages([]);
    setMemory(createEmptyMemory());
    setError("");
    setStopped(false);
    setShowMemory(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-950 text-white">

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-2xl font-bold text-indigo-400">
            Nexus AI
          </h1>

          <p className="text-xs text-slate-400">
            Memory-powered AI Assistant
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          <button
            aria-expanded={showMemory}
            onClick={() => setShowMemory((prev) => !prev)}
            className={`rounded-lg px-4 py-2 ${
              showMemory
                ? "bg-indigo-600"
                : "bg-slate-800 hover:bg-slate-700"
            }`}
          >
            Memory
          </button>

          <button
            aria-expanded={showSettings}
            onClick={() => setShowSettings((prev) => !prev)}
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

      {/* Mode selector */}
      <ModeSelector
        mode={mode}
        onModeChange={setMode}
        loading={loading}
      />

      {/* AI Settings */}
      {showSettings && (
        <AISettings
          settings={settings}
          onSettingsChange={setSettings}
          loading={loading}
        />
      )}

      {/* Memory panel */}
      {showMemory && (
        <section className="max-h-60 overflow-y-auto border-b border-slate-800 bg-slate-900 px-6 py-4">

          <h2 className="mb-3 font-semibold text-indigo-400">
            Conversation Memory
          </h2>

          <div className="mb-3 grid grid-cols-2 gap-3">

            <div className="rounded-xl bg-slate-800 p-3">
              <p className="text-xs text-slate-400">
                Recent Messages
              </p>

              <p className="text-2xl font-bold">
                {memory.messages.length}
              </p>
            </div>

            <div className="rounded-xl bg-slate-800 p-3">
              <p className="text-xs text-slate-400">
                Summary Memory
              </p>

              <p className="text-lg font-bold text-indigo-400">
                {memory.summary ? "Active" : "Not generated"}
              </p>
            </div>

          </div>

          <div className="rounded-xl bg-slate-800 p-3">

            <p className="mb-2 text-sm font-semibold">
              Memory Summary
            </p>

            <p className="whitespace-pre-wrap break-words text-sm text-slate-300">
              {memory.summary ||
                "Memory summary will appear when older conversation is compressed."}
            </p>

          </div>
        </section>
      )}

      {/* Memory status */}
      {messages.length > 0 && (
        <div className="border-b border-slate-800 px-6 py-2 text-center text-xs text-slate-400">

          {memory.messages.length} recent messages

          {" \u2022 "}

          {memory.summary
            ? "Summary memory active"
            : "Short-term memory active"}

          {compressing && (
            <span className="animate-pulse text-indigo-400">
              {" \u2022 Compressing memory..."}
            </span>
          )}

        </div>
      )}

      {/* Chat messages */}
      <main className="min-h-0 flex-1 overflow-y-auto p-6">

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

          {messages.map(
            (message) =>
              message.content && (
                <ChatMessage
                  key={message.id}
                  role={message.role}
                  content={message.content}
                />
              )
          )}

          {loading && (
            <p className="animate-pulse text-sm text-indigo-400">
              {compressing
                ? "Optimizing conversation memory..."
                : messages.at(-1)?.content
                ? "Generating response..."
                : "Nexus AI is thinking..."}
            </p>
          )}

          {stopped && (
            <p className="text-sm text-slate-400">
              Response stopped. Incomplete turn excluded from memory.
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
      <div className="mx-auto w-full max-w-3xl shrink-0">

        <ChatInput
          onSend={handleSend}
          loading={loading}
          onStop={handleStop}
        />

      </div>
    </div>
  );
}


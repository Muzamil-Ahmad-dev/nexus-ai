import { useState, useEffect, useRef } from "react";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import { sendMessage } from "../services/chatApi";

export default function ChatWindow() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleSend = async (message) => {
    if (loading) return;

    setError("");
    setMessages((prev) => [
      ...prev,
      { role: "user", content: message },
    ]);

    setLoading(true);

    try {
      const reply = await sendMessage(message);

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: reply },
      ]);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-dvh flex-col bg-slate-950 text-white">

      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <h1 className="text-2xl font-bold text-indigo-400">
          Nexus AI
        </h1>

        <button
          disabled={loading}
          onClick={() => {
            setMessages([]);
            setError("");
          }}
          className="rounded-lg bg-slate-800 px-4 py-2 hover:bg-slate-700 disabled:opacity-50"
        >
          + New Chat
        </button>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-3xl space-y-4">

          {messages.length === 0 && (
            <div className="py-24 text-center">
              <h2 className="text-4xl font-bold">
                Welcome to Nexus AI
              </h2>

              <p className="mt-3 text-slate-400">
                How can I help you today?
              </p>
            </div>
          )}

          {messages.map((message, index) => (
            <ChatMessage
              key={index}
              role={message.role}
              content={message.content}
            />
          ))}

          {loading && (
            <p className="animate-pulse text-indigo-400">
              Nexus AI is thinking...
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-red-950 p-3 text-red-400">
              {error}
            </p>
          )}

          <div ref={bottomRef} />
        </div>
      </main>

      {/* Chat Input */}
      <div className="mx-auto w-full max-w-3xl">
        <ChatInput
          onSend={handleSend}
          loading={loading}
        />
      </div>
    </div>
  );
}
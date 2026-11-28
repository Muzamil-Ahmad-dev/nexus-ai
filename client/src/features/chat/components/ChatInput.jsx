 import { useState } from "react";

export default function ChatInput({ onSend, loading }) {
  const [message, setMessage] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!message.trim() || loading) return;

    onSend(message.trim());
    setMessage("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex gap-3 border-t border-slate-800 p-4"
    >
      <input
        id="chat-message"
        name="message"
        type="text"
        aria-label="Chat message"
        autoComplete="off"
        value={message}
        disabled={loading}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Ask Nexus AI anything..."
        className="min-w-0 flex-1 rounded-xl bg-slate-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
      />

      <button
        type="submit"
        disabled={loading || !message.trim()}
        className="shrink-0 rounded-xl bg-indigo-600 px-6 py-3 text-white hover:bg-indigo-500 disabled:opacity-50"
      >
        {loading ? "Wait..." : "Send"}
      </button>
    </form>
  );
}
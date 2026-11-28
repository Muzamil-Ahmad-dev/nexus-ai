import { useState } from "react";

export default function ChatInput({
  onSend,
  loading,
  disabled = false,
  onStop,
}) {
  const [message, setMessage] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!message.trim() || loading || disabled) return;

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
        maxLength={10000}
        disabled={loading || disabled}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Ask Nexus AI anything..."
        className="min-w-0 flex-1 rounded-xl bg-slate-800 px-4 py-3 text-white outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
      />

      {loading ? (
        <button
          type="button"
          onClick={onStop}
          className="shrink-0 rounded-xl bg-red-600 px-5 py-3 text-white hover:bg-red-500"
        >
          Stop
        </button>
      ) : (
        <button
          type="submit"
          disabled={!message.trim() || disabled}
          className="shrink-0 rounded-xl bg-indigo-600 px-6 py-3 text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          Send
        </button>
      )}
    </form>
  );
}

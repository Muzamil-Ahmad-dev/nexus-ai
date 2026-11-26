export default function ChatMessage({ role, content }) {
  const isUser = role === "user";

  return (
    <div
      className={`flex ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
          isUser
            ? "bg-indigo-600 text-white"
            : "bg-slate-800 text-slate-200"
        }`}
      >
        <p className="mb-1 text-xs font-semibold opacity-70">
          {isUser ? "You" : "Nexus AI"}
        </p>

        <p className="whitespace-pre-wrap break-words">
          {content}
        </p>
      </div>
    </div>
  );
}
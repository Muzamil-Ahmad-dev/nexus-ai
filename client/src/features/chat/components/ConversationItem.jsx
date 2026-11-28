export default function ConversationItem({
  conversation,
  active,
  disabled,
  onSelect,
  onRename,
  onDelete,
}) {
  const id = conversation._id;

  return (
    <div
      className={`group flex items-center gap-1 rounded-lg ${
        active
          ? "bg-indigo-600/20 ring-1 ring-indigo-500/40"
          : "hover:bg-slate-800"
      }`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSelect(id)}
        aria-current={active ? "true" : undefined}
        className="min-w-0 flex-1 rounded-lg px-3 py-3 text-left disabled:opacity-50"
      >
        <p
          className={`truncate text-sm font-medium ${
            active ? "text-indigo-300" : "text-slate-200"
          }`}
          title={conversation.title}
        >
          {conversation.title || "New Conversation"}
        </p>

        <p className="mt-1 text-xs capitalize text-slate-500">
          {conversation.mode || "general"}
          {" | "}
          {conversation.messageCount ?? 0} messages
        </p>
      </button>

      <div className="flex shrink-0 items-center gap-1 pr-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRename(conversation)}
          title="Rename conversation"
          aria-label={`Rename ${conversation.title}`}
          className="rounded-md px-2 py-2 text-slate-400 hover:bg-slate-700 hover:text-white disabled:opacity-50"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="m16 3 5 5L8 21H3v-5L16 3Z" />
            <path d="m13 6 5 5" />
          </svg>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onDelete(conversation)}
          title="Delete conversation"
          aria-label={`Delete ${conversation.title}`}
          className="rounded-md px-2 py-2 text-slate-400 hover:bg-red-950 hover:text-red-400 disabled:opacity-50"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

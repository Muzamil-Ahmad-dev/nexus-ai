import ConversationItem from "./ConversationItem";

export default function ConversationSidebar({
  conversations = [],
  activeConversationId = null,
  loading = false,
  disabled = false,
  error = "",
  hasNextPage = false,
  loadingMore = false,
  onNewChat,
  onSelect,
  onRename,
  onDelete,
  onLoadMore,
  onRefresh,
  onClose,
}) {
  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-r border-slate-800 bg-slate-900 text-white">
      <header className="shrink-0 border-b border-slate-800 p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-indigo-400">
              Conversations
            </h2>

            <p className="text-xs text-slate-500">
              Your saved chat history
            </p>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="rounded-lg bg-slate-800 px-3 py-2 text-sm lg:hidden"
            >
              Close
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={disabled || loading}
          onClick={onNewChat}
          className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold transition hover:bg-indigo-500 disabled:opacity-50"
        >
          + New Chat
        </button>
      </header>

      <div className="flex shrink-0 items-center justify-between px-4 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Chat History
        </span>

        <button
          type="button"
          disabled={disabled || loading || loadingMore}
          onClick={onRefresh}
          className="rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {loading && (
          <p role="status" className="animate-pulse p-4 text-center text-sm text-slate-400">
            Loading conversations...
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-950 p-3 text-xs text-red-400">
            {error}
          </p>
        )}

        {!loading && !error && conversations.length === 0 && (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-slate-400">
              No conversations yet
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Start a new chat to build your history.
            </p>
          </div>
        )}

        {conversations.map((conversation) => (
          <ConversationItem
            key={conversation._id}
            conversation={conversation}
            active={conversation._id === activeConversationId}
            disabled={disabled || loading}
            onSelect={onSelect}
            onRename={onRename}
            onDelete={onDelete}
          />
        ))}

        {hasNextPage && (
          <button
            type="button"
            disabled={disabled || loading || loadingMore}
            onClick={onLoadMore}
            className="mt-3 w-full rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 disabled:opacity-50"
          >
            {loadingMore ? "Loading..." : "Load more conversations"}
          </button>
        )}
      </div>

      <footer className="shrink-0 border-t border-slate-800 p-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-400" />

          <p className="text-xs text-slate-400">
            Saved conversation history
          </p>
        </div>
      </footer>
    </aside>
  );
}

import SavedPlanItem from "./SavedPlanItem";

export default function SavedPlansSidebar({
  plans = [],
  activePlanId = null,
  loading = false,
  disabled = false,
  error = "",
  hasNextPage = false,
  loadingMore = false,
  onNewPlan,
  onSelect,
  onDelete,
  onRefresh,
  onLoadMore,
  onClose,
}) {
  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-r border-slate-800 bg-slate-900">

      <header className="shrink-0 space-y-4 border-b border-slate-800 p-4">

        <div className="flex items-start justify-between gap-2">

          <div>
            <h2 className="text-lg font-bold text-indigo-400">
              Saved Plans
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Your AI-generated task plans
            </p>
          </div>

          {onClose && (
            <button
              type="button"
              aria-label="Close saved plans"
              onClick={onClose}
              className="rounded-lg bg-slate-800 px-3 py-1 text-slate-400 lg:hidden"
            >
              X
            </button>
          )}

        </div>

        <button
          type="button"
          disabled={disabled || loading}
          onClick={onNewPlan}
          className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          + New Plan
        </button>

        <div className="flex items-center justify-between">

          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Plan History
          </span>

          <button
            type="button"
            disabled={disabled || loading}
            onClick={onRefresh}
            className="text-xs text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
          >
            Refresh
          </button>

        </div>

      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">

        {loading && (
          <div role="status" aria-label="Loading saved plans">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="mb-3 animate-pulse space-y-3 rounded-xl border border-slate-800 p-4"
              >
                <div className="h-4 w-3/4 rounded bg-slate-800" />
                <div className="h-3 w-1/2 rounded bg-slate-800" />
                <div className="h-1.5 rounded bg-slate-800" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-900 bg-red-950/50 p-3 text-xs text-red-400"
          >
            {error}
          </div>
        )}

        {!loading && !error && plans.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-700 px-4 py-10 text-center">

            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="3" width="16" height="18" rx="2" />
                <path d="m8 9 2 2 4-4M8 16h8" />
              </svg>
            </div>

            <h3 className="text-sm font-medium text-slate-300">
              No saved plans
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Generate your first AI task plan to start tracking your progress.
            </p>

          </div>
        )}

        {plans.map((plan) => (
          <SavedPlanItem
            key={plan._id}
            plan={plan}
            active={activePlanId === plan._id}
            disabled={disabled || loading}
            onSelect={onSelect}
            onDelete={onDelete}
          />
        ))}

        {hasNextPage && (
          <button
            type="button"
            disabled={disabled || loadingMore}
            onClick={onLoadMore}
            className="w-full rounded-lg border border-slate-700 py-2 text-xs text-slate-400 transition hover:bg-slate-800 disabled:opacity-50"
          >
            {loadingMore ? "Loading..." : "Load more plans"}
          </button>
        )}

      </div>

      <footer className="shrink-0 border-t border-slate-800 p-4">

        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-green-500" />

          <p className="text-xs text-slate-400">
            Persistent plan storage
          </p>
        </div>

      </footer>

    </aside>
  );
}

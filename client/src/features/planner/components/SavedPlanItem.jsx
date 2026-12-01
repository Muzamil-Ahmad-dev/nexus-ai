export default function SavedPlanItem({
  plan,
  active,
  disabled,
  onSelect,
  onDelete,
}) {
  const total = plan.tasks.length;

  const completed = plan.tasks.filter(
    (task) => task.completed
  ).length;

  const progress = total
    ? Math.round((completed / total) * 100)
    : 0;

  return (
    <div
      className={`group rounded-xl border p-3 transition ${
        active
          ? "border-indigo-500/50 bg-indigo-500/10"
          : "border-slate-800 bg-slate-900 hover:border-slate-600"
      }`}
    >
      <div className="flex items-start gap-2">

        <button
          type="button"
          disabled={disabled}
          aria-pressed={active}
          onClick={() => onSelect(plan._id)}
          className="min-w-0 flex-1 text-left disabled:opacity-50"
        >
          <h3 className="truncate text-sm font-medium text-slate-200">
            {plan.title}
          </h3>

          <p className="mt-1 truncate text-xs text-slate-500">
            {plan.goal}
          </p>
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-label={`Delete ${plan.title}`}
          title="Delete plan"
          onClick={() => onDelete(plan)}
          className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6M14 10v6" />
          </svg>
        </button>

      </div>

      <div className="mt-4 flex justify-between text-xs">
        <span className="text-slate-400">
          {completed}/{total} completed
        </span>

        <span
          className={
            progress === 100
              ? "text-green-400"
              : "text-indigo-400"
          }
        >
          {progress}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={`${plan.title} progress`}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            progress === 100
              ? "bg-green-500"
              : "bg-indigo-500"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

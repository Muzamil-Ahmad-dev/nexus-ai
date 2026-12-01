const PRIORITY_STYLES = {
  high: "bg-red-500/10 text-red-400",
  medium: "bg-yellow-500/10 text-yellow-400",
  low: "bg-green-500/10 text-green-400",
};

export default function TaskCard({
  task,
  index,
  completed,
  onToggle,
  disabled = false,
}) {
  return (
    <div
      className={`rounded-xl border border-slate-800
        bg-slate-900 p-4 transition
        ${completed ? "opacity-60" : ""}`}
    >
      <div className="flex items-start gap-4">

        <input
          type="checkbox"
          checked={completed}
          onChange={onToggle}
          disabled={disabled}
          aria-label={`Complete ${task.title}`}
          className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        />

        <div className="min-w-0 flex-1">

          <h3
            className={`font-semibold ${
              completed ? "line-through" : ""
            }`}
          >
            {index + 1}. {task.title}
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            {task.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">

            <span
              className={`rounded-full px-3 py-1 text-xs font-medium
                ${PRIORITY_STYLES[task.priority] || ""}`}
            >
              {task.priority.toUpperCase()}
            </span>

            <span className="text-xs text-slate-400">
              {task.estimatedMinutes} minutes
            </span>

          </div>
        </div>
      </div>
    </div>
  );
}
export default function UploadProgress({
  progress = 0,
  onCancel,
  canCancel = true,
}) {
  const percentage = Math.min(
    100,
    Math.max(0, Math.round(progress || 0))
  );

  const waitingForServer = percentage === 100;

  return (
    <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-200">
          {waitingForServer
            ? "Waiting for server confirmation..."
            : "Uploading document..."}
        </p>

        <span className="text-sm font-semibold text-indigo-400">
          {percentage}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Document upload progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
        className="h-2 overflow-hidden rounded-full bg-slate-700"
      >
        <div
          className="h-full rounded-full bg-indigo-500 transition-all duration-200"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p
          role="status"
          className="text-xs text-slate-400"
        >
          {waitingForServer
            ? "File transferred. Confirming storage."
            : "Please wait while your file is transferred."}
        </p>

        {canCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-400 transition hover:bg-red-500/10"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

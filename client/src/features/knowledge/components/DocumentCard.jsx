import {
  formatFileSize,
} from "../utils/formatFileSize.js";

import {
  getDocumentStatus,
} from "../utils/documentStatus.js";

export default function DocumentCard({
  document,
  selected = false,
  disabled = false,
  onSelect,
  onDelete,
}) {
  const isPDF = document.extension === ".pdf";

  const status = getDocumentStatus(
    document.status
  );

  const uploadedDate = new Date(
    document.createdAt
  ).toLocaleDateString();

  const cannotDelete =
    disabled || document.status === "processing";

  return (
    <article
      className={`rounded-xl border bg-slate-900 p-4 transition ${
        selected
          ? "border-indigo-500"
          : "border-slate-800 hover:border-slate-600"
      }`}
    >
      <div className="flex items-start gap-3">

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
            isPDF
              ? "bg-red-500/10 text-red-400"
              : "bg-blue-500/10 text-blue-400"
          }`}
        >
          {isPDF ? "PDF" : "TXT"}
        </div>

        <div className="min-w-0 flex-1">

          <h3
            title={document.originalName}
            className="truncate text-sm font-semibold text-slate-100"
          >
            {document.originalName}
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            {formatFileSize(document.size)}
            {" | "}
            {isPDF ? "PDF document" : "Text document"}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">

            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}
            >
              {status.label}
            </span>

            <span className="text-xs text-slate-500">
              {uploadedDate}
            </span>

          </div>

        </div>

      </div>

      <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-800 pt-3">

        <button
          type="button"
          disabled={disabled}
          onClick={() => onSelect(document._id)}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
        >
          View details
        </button>

        <button
          type="button"
          disabled={cannotDelete}
          onClick={() => onDelete(document)}
          className="rounded-lg border border-red-500/20 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
        >
          Delete
        </button>

      </div>

    </article>
  );
}

import ExtractedTextPreview from "./ExtractedTextPreview.jsx";

import DocumentActions from "./DocumentActions.jsx";

import {
  formatFileSize,
} from "../utils/formatFileSize.js";

import {
  getDocumentStatus,
} from "../utils/documentStatus.js";

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};

function DetailItem({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg bg-slate-950/60 p-3">
      <dt className="text-xs text-slate-400">
        {label}
      </dt>

      <dd className="mt-1 break-words text-sm font-medium text-slate-200">
        {value}
      </dd>
    </div>
  );
}

export default function DocumentDetails({
  document,
  busy = false,
  onClose,
  onDelete,
  processing = false,
  onExtract,
  onRetry,
  onReextract,
  onRefresh,
}) {
  if (!document) return null;

  const status = getDocumentStatus(
    document.status
  );

  const isPDF = document.extension === ".pdf";

  const cannotDelete =
    busy || document.status === "processing";

  return (
    <section className="space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-5">

      <div className="flex items-center justify-between gap-3">

        <h2 className="text-lg font-semibold text-slate-100">
          Document details
        </h2>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Close document details"
          className="rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-slate-800 disabled:opacity-40"
        >
          Close
        </button>

      </div>

      <div className="flex items-start gap-3">

        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
          isPDF
            ? "bg-red-500/10 text-red-400"
            : "bg-blue-500/10 text-blue-400"
        }`}>
          {isPDF ? "PDF" : "TXT"}
        </div>

        <div className="min-w-0 flex-1">

          <h3 className="break-all font-semibold text-slate-100">
            {document.originalName}
          </h3>

          <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-medium ${status.className}`}>
            {status.label}
          </span>

        </div>

      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">

        <DetailItem
          label="File size"
          value={formatFileSize(document.size)}
        />

        <DetailItem
          label="File type"
          value={document.mimeType}
        />

        <DetailItem
          label="Uploaded at"
          value={formatDate(document.createdAt)}
        />

        <DetailItem
          label="Last updated"
          value={formatDate(document.updatedAt)}
        />

        <DetailItem
          label="Pages"
          value={isPDF ? document.pageCount ?? 0 : "Not applicable"}
        />

        <DetailItem
          label="Characters"
          value={Number(document.characterCount ?? 0).toLocaleString()}
        />

        <DetailItem
          label="Chunks"
          value={Number(document.chunkCount ?? 0).toLocaleString()}
        />

        <DetailItem
          label="Processed at"
          value={formatDate(document.processedAt)}
        />

      </dl>

      {document.status === "uploaded" && (
        <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3">

          <p className="text-sm font-medium text-blue-400">
            Document stored successfully
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Text extraction and AI indexing have not
            been performed yet.
          </p>

        </div>
      )}

      {document.status === "failed" &&
        document.errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
          >
            {document.errorMessage}
          </div>
        )}

      <DocumentActions
        document={document}
        busy={busy}
        processing={processing}
        onExtract={onExtract}
        onRetry={onRetry}
        onReextract={onReextract}
        onRefresh={onRefresh}
      />

      <ExtractedTextPreview
        key={`${document._id}:${document.processedAt ?? ""}`}
        document={document}
        busy={busy}
      />

      <div className="border-t border-slate-800 pt-4">

        <button
          type="button"
          disabled={cannotDelete}
          onClick={() => onDelete(document)}
          className="w-full rounded-lg border border-red-500/30 px-4 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
        >
          Delete document
        </button>

      </div>

    </section>
  );
}

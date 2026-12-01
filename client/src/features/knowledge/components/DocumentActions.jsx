import {
  EXTRACTION_CONFIG,
} from "../config/extraction.config.js";

const { STATUS } = EXTRACTION_CONFIG;

export default function DocumentActions({
  document,
  busy = false,
  processing = false,
  onExtract,
  onRetry,
  onReextract,
  onRefresh,
}) {
  if (!document) return null;

  const status = document.status;

  const handleReextract = () => {
    const confirmed = window.confirm(
      "Re-extract this document? Existing extracted text will be replaced."
    );

    if (confirmed) {
      onReextract();
    }
  };

  const primaryClass =
    "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

  const secondaryClass =
    "rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <section className="space-y-3 rounded-xl border border-slate-700 bg-slate-950/60 p-4">
      <h3 className="text-sm font-semibold text-slate-100">
        Text extraction
      </h3>

      {processing ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg bg-indigo-500/10 p-3 text-sm text-indigo-300"
        >
          <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-indigo-500/20 border-t-indigo-400" />

          <div>
            <p className="font-medium">
              Extracting document text...
            </p>

            <p className="mt-1 text-xs">
              Please wait while the document is processed.
            </p>
          </div>
        </div>
      ) : (
        <>
          {status === STATUS.UPLOADED && (
            <p className="text-sm text-slate-400">
              Extract readable text from this document
              to prepare it for your knowledge base.
            </p>
          )}

          {status === STATUS.PROCESSING && (
            <p className="text-sm text-amber-400">
              This document is being processed.
              Refresh its status to check the result.
            </p>
          )}

          {status === STATUS.READY && (
            <p className="text-sm text-emerald-400">
              Document text has been extracted successfully.
            </p>
          )}

          {status === STATUS.FAILED && (
            <p className="text-sm text-red-400">
              Extraction failed. You can retry processing
              this document.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {status === STATUS.UPLOADED && (
              <button
                type="button"
                disabled={busy}
                onClick={onExtract}
                className={primaryClass}
              >
                Extract text
              </button>
            )}

            {status === STATUS.FAILED && (
              <button
                type="button"
                disabled={busy}
                onClick={onRetry}
                className={primaryClass}
              >
                Retry extraction
              </button>
            )}

            {status === STATUS.READY && (
              <button
                type="button"
                disabled={busy}
                onClick={handleReextract}
                className={secondaryClass}
              >
                Re-extract text
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={onRefresh}
              className={secondaryClass}
            >
              Refresh status
            </button>
          </div>
        </>
      )}

      <div className="border-t border-slate-700 pt-3">
        <p className="text-xs text-slate-500">
          Processing attempts: {document.processingAttempts ?? 0}
        </p>
      </div>
    </section>
  );
}

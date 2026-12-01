import { useState } from "react";

import PdfPageNavigation from "./PdfPageNavigation.jsx";

import TextPaginationControls from "./TextPaginationControls.jsx";

import {
  useExtractedText,
} from "../hooks/useExtractedText.js";

export default function ExtractedTextPreview({
  document,
  busy = false,
}) {
  const [pageNumber, setPageNumber] = useState(null);

  const isPDF = document?.extension === ".pdf";

  const selectedPage =
    isPDF &&
    Number.isInteger(pageNumber) &&
    pageNumber >= 1 &&
    pageNumber <= document.pageCount
      ? pageNumber
      : null;

  const enabled =
    document?.status === "ready" && !busy;

  const {
    text,
    pagination,
    loading,
    loadingMore,
    error,
    refreshText,
    loadMoreText,
  } = useExtractedText(
    document?._id,
    enabled,
    document?.processedAt ?? null,
    selectedPage
  );

  if (document?.status !== "ready") {
    return null;
  }

  const formatNumber = (value) =>
    Number(value ?? 0).toLocaleString();

  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-slate-700 bg-slate-950/60 p-4">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            Extracted text preview
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Readable text extracted from your document.
          </p>
        </div>

        <button
          type="button"
          disabled={busy || loading || loadingMore}
          onClick={refreshText}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-40"
        >
          Refresh text
        </button>

      </div>

      {isPDF && document.pageCount > 0 && (
        <PdfPageNavigation
          pageCount={document.pageCount}
          pageNumber={selectedPage}
          disabled={busy}
          onPageChange={setPageNumber}
        />
      )}

      {busy ? (
        <p
          role="status"
          className="text-sm text-slate-400"
        >
          Preview temporarily unavailable during document operations.
        </p>
      ) : loading ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg bg-slate-900 p-4"
        >
          <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-indigo-500/20 border-t-indigo-400" />

          <p className="text-sm text-slate-400">
            Loading extracted text...
          </p>
        </div>
      ) : (
        <>

          {error && (
            <div
              role="alert"
              className="space-y-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3"
            >
              <p className="break-words text-sm text-red-400">
                {error}
              </p>

              <button
                type="button"
                onClick={refreshText}
                className="rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"
              >
                Refresh preview
              </button>
            </div>
          )}

          {pagination ? (
            <>

              <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">

                <span>
                  Loaded:{" "}
                  <strong className="text-slate-200">
                    {formatNumber(text.length)}
                  </strong>
                </span>

                <span>
                  Total:{" "}
                  <strong className="text-slate-200">
                    {formatNumber(
                      pagination.totalCharacters
                    )}
                  </strong>
                </span>

              </div>

              <div
                key={`${document._id}:${selectedPage ?? "all"}`}
                tabIndex={0}
                aria-label="Extracted document text"
                className="max-h-96 min-h-32 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {text ? (
                  <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-slate-300">
                    {text}
                  </pre>
                ) : (
                  <p className="text-sm text-slate-500">
                    No readable text available in this selection.
                  </p>
                )}
              </div>

              <TextPaginationControls
                key={`${document._id}:${selectedPage ?? "all"}:${text.length}`}
                text={text}
                pagination={pagination}
                loadingMore={loadingMore}
                disabled={busy || Boolean(error)}
                onLoadMore={loadMoreText}
              />

            </>
          ) : !error ? (
            <p className="text-sm text-slate-500">
              Preparing text preview...
            </p>
          ) : null}

        </>
      )}

    </section>
  );
}

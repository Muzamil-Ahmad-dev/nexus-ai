import DocumentCard from "./DocumentCard.jsx";

export default function DocumentList({
  documents = [],
  pagination,
  selectedDocumentId = null,
  loading = false,
  busy = false,
  onRefresh,
  onLoadMore,
  onSelect,
  onDelete,
}) {
  const initialLoading =
    loading && documents.length === 0;

  return (
    <section className="space-y-4">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Your documents
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Showing {documents.length} of{" "}
            {pagination.total} documents
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={onRefresh}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`h-4 w-4 ${
              loading ? "animate-spin" : ""
            }`}
            aria-hidden="true"
          >
            <path d="M20 7v5h-5" />
            <path d="M4 17v-5h5" />
            <path d="M6 8a7 7 0 0 1 12-2l2 6" />
            <path d="M18 16a7 7 0 0 1-12 2l-2-6" />
          </svg>

          Refresh
        </button>

      </div>

      {initialLoading ? (
        <div
          role="status"
          className="space-y-3"
        >
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-xl border border-slate-800 bg-slate-900 p-5"
            >
              <div className="flex gap-3">

                <div className="h-12 w-12 rounded-lg bg-slate-800" />

                <div className="flex-1 space-y-3">
                  <div className="h-4 w-2/3 rounded bg-slate-800" />
                  <div className="h-3 w-1/3 rounded bg-slate-800" />
                </div>

              </div>
            </div>
          ))}

          <span className="sr-only">
            Loading documents
          </span>

        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">

          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-slate-800 text-slate-400">

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
              <path d="M8 13h8" />
              <path d="M8 17h5" />
            </svg>

          </div>

          <h3 className="font-semibold text-slate-200">
            No documents to display
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Upload a PDF or TXT file to get started,
            or refresh to try loading your documents again.
          </p>

        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">

          {documents.map((document) => (
            <DocumentCard
              key={document._id}
              document={document}
              selected={
                selectedDocumentId === document._id
              }
              disabled={busy}
              onSelect={onSelect}
              onDelete={onDelete}
            />
          ))}

        </div>
      )}

      {pagination.hasNextPage && (
        <div className="flex justify-center pt-2">

          <button
            type="button"
            disabled={busy}
            onClick={onLoadMore}
            className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
          >
            {loading
              ? "Loading..."
              : "Load more documents"}
          </button>

        </div>
      )}

    </section>
  );
}

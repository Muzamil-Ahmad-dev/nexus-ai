import {
  useDocuments,
} from "../hooks/useDocuments.js";

import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

import {
  formatFileSize,
} from "../utils/formatFileSize.js";

import DocumentUploader from "./DocumentUploader.jsx";
import DocumentList from "./DocumentList.jsx";
import DocumentDetails from "./DocumentDetails.jsx";

function StatCard({ label, value, description }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-4">

      <p className="text-xs font-medium text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-xl font-semibold text-slate-100 sm:text-2xl">
        {value}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {description}
      </p>

    </div>
  );
}

export default function KnowledgeBase() {
  const {
    documents,
    pagination,
    selectedDocument,
    selectedFile,

    listLoading,
    operation,
    busy,
    uploading,
    uploadProgress,

    error,
    notice,

    refreshDocuments,
    loadMoreDocuments,

    selectFile,
    clearSelectedFile,
    uploadSelectedFile,
    cancelUpload,

    selectDocument,
    closeDocument,
    removeDocument,

    extractSelectedDocument,
    retrySelectedDocument,
    reextractSelectedDocument,
    refreshSelectedDocument,
    processing,

    clearMessages,
  } = useDocuments();

  const maxDocuments =
    DOCUMENT_CONFIG.MAX_DOCUMENTS_PER_USER;

  const loadedStorage = documents.reduce(
    (total, document) =>
      total + document.size,
    0
  );

  const capacityPercentage = Math.min(
    100,
    Math.round(
      (pagination.total / maxDocuments) * 100
    )
  );

  const handleDelete = async (document) => {
    if (
      busy ||
      document.status === "processing"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${document.originalName}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    await removeDocument(document._id);
  };

  return (
    <main className="h-full overflow-y-auto bg-slate-950">

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">

        <header>

          <div className="flex flex-wrap items-center gap-3">

            <h1 className="text-2xl font-bold text-slate-100 sm:text-3xl">
              Knowledge Base
            </h1>

            <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-400">
              Document library
            </span>

          </div>

          <p className="mt-2 text-sm text-slate-400">
            Upload and manage documents for your AI knowledge base.
          </p>

        </header>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

          <StatCard
            label="Total documents"
            value={listLoading && documents.length === 0
              ? "..."
              : pagination.total}
            description="Documents in your library"
          />

          <StatCard
            label="Loaded document size"
            value={formatFileSize(loadedStorage)}
            description={`${documents.length} loaded documents`}
          />

          <StatCard
            label="Document capacity"
            value={`${pagination.total} / ${maxDocuments}`}
            description={`${capacityPercentage}% of limit used`}
          />

        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all"
            style={{
              width: `${capacityPercentage}%`,
            }}
          />
        </div>

        {(error || notice) && (
          <div className="space-y-2">

            {error && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
              >
                <span>{error}</span>

                <button
                  type="button"
                  onClick={clearMessages}
                  aria-label="Dismiss error"
                  className="shrink-0 text-xs"
                >
                  Dismiss
                </button>

              </div>
            )}

            {notice && (
              <div
                role="status"
                className="flex items-start justify-between gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-sm text-indigo-300"
              >
                <span>{notice}</span>

                <button
                  type="button"
                  onClick={clearMessages}
                  aria-label="Dismiss notification"
                  className="shrink-0 text-xs"
                >
                  Dismiss
                </button>

              </div>
            )}

          </div>
        )}

        <DocumentUploader
          selectedFile={selectedFile}
          totalDocuments={pagination.total}
          busy={busy}
          uploading={uploading}
          uploadProgress={uploadProgress}
          onSelectFile={selectFile}
          onClearFile={clearSelectedFile}
          onUpload={uploadSelectedFile}
          onCancel={cancelUpload}
        />

        {operation === "details" && (
          <p
            role="status"
            className="text-sm text-indigo-400"
          >
            Loading document details...
          </p>
        )}

        {operation === "delete" && (
          <p
            role="status"
            className="text-sm text-slate-400"
          >
            Deleting document...
          </p>
        )}

        <div className={`grid items-start gap-6 ${
          selectedDocument
            ? "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_440px] xl:grid-cols-[minmax(0,1fr)_520px]"
            : "grid-cols-1"
        }`}>

          <DocumentList
            documents={documents}
            pagination={pagination}
            selectedDocumentId={
              selectedDocument?._id
            }
            loading={listLoading}
            busy={busy}
            onRefresh={refreshDocuments}
            onLoadMore={loadMoreDocuments}
            onSelect={selectDocument}
            onDelete={handleDelete}
          />

          {selectedDocument && (
            <DocumentDetails
              document={selectedDocument}
              busy={busy}
              onClose={closeDocument}
              processing={processing}
              onExtract={extractSelectedDocument}
              onRetry={retrySelectedDocument}
              onReextract={reextractSelectedDocument}
              onRefresh={refreshSelectedDocument}
              onDelete={handleDelete}
            />
          )}

        </div>

      </div>

    </main>
  );
}

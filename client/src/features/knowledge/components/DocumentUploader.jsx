import { useRef, useState } from "react";

import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

import {
  formatFileSize,
} from "../utils/formatFileSize.js";

import UploadProgress from "./UploadProgress.jsx";

export default function DocumentUploader({
  selectedFile,
  totalDocuments = 0,
  busy = false,
  uploading = false,
  uploadProgress = 0,
  onSelectFile,
  onClearFile,
  onUpload,
  onCancel,
}) {
  const inputRef = useRef(null);

  const dragDepthRef = useRef(0);

  const [dragging, setDragging] = useState(false);

  const [selectionError, setSelectionError] =
    useState("");

  const quotaReached =
    totalDocuments >=
    DOCUMENT_CONFIG.MAX_DOCUMENTS_PER_USER;

  const disabled = busy || quotaReached;

  const handleFiles = (files) => {
    if (disabled || !files?.length) return;

    setSelectionError("");

    if (files.length !== 1) {
      setSelectionError(
        "Please select one document at a time"
      );

      return;
    }

    onSelectFile(files[0]);
  };

  const handleInputChange = (event) => {
    handleFiles(event.target.files);

    event.target.value = "";
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (disabled) return;

    dragDepthRef.current += 1;

    setDragging(true);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();

    event.dataTransfer.dropEffect =
      disabled ? "none" : "copy";
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();

    dragDepthRef.current = Math.max(
      0,
      dragDepthRef.current - 1
    );

    if (dragDepthRef.current === 0) {
      setDragging(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();

    dragDepthRef.current = 0;

    setDragging(false);

    if (!disabled) {
      handleFiles(event.dataTransfer.files);
    }
  };

  const handleClear = () => {
    setSelectionError("");

    onClearFile();
  };

  return (
    <section className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept={DOCUMENT_CONFIG.ACCEPTED_FILE_TYPES}
        onChange={handleInputChange}
        disabled={disabled}
        aria-label="Select document"
        className="hidden"
      />

      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-10 ${
          disabled
            ? "border-slate-800 bg-slate-900/40 opacity-60"
            : dragging
              ? "border-indigo-400 bg-indigo-500/10"
              : "border-slate-700 bg-slate-900/50 hover:border-indigo-500/60"
        }`}
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <path d="M12 16V4" />
            <path d="m7 9 5-5 5 5" />
            <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
          </svg>
        </div>

        <h3 className="font-semibold text-slate-100">
          {dragging && !disabled
            ? "Drop your document here"
            : "Drag and drop your document"}
        </h3>

        <p className="mt-2 text-sm text-slate-400">
          PDF or TXT files up to 10 MiB
        </p>

        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="mt-5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Browse files
        </button>

        <p className="mt-3 text-xs text-slate-500">
          One document per upload
        </p>
      </div>

      {quotaReached && (
        <p
          role="alert"
          className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-400"
        >
          Document limit reached. Delete a document
          before uploading another.
        </p>
      )}

      {selectionError && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400"
        >
          {selectionError}
        </p>
      )}

      {selectedFile && (
        <div className="space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-xs font-bold text-indigo-400">
              {selectedFile.name
                .split(".")
                .pop()
                .toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p
                title={selectedFile.name}
                className="truncate text-sm font-medium text-slate-100"
              >
                {selectedFile.name}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleClear}
              className="rounded-lg px-3 py-2 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-40"
            >
              Remove
            </button>
          </div>

          {!uploading && (
            <button
              type="button"
              disabled={disabled}
              onClick={onUpload}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Upload document
            </button>
          )}
        </div>
      )}

      {uploading && (
        <UploadProgress
          progress={uploadProgress}
          onCancel={onCancel}
          canCancel={Boolean(selectedFile)}
        />
      )}
    </section>
  );
}

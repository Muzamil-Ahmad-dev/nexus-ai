import { useState } from "react";

import {
  copyText,
} from "../utils/copyText.js";

export default function TextPaginationControls({
  text,
  pagination,
  loadingMore = false,
  disabled = false,
  onLoadMore,
}) {
  const [copying, setCopying] = useState(false);
  const [copyNotice, setCopyNotice] = useState("");
  const [copyError, setCopyError] = useState("");

  if (!pagination) return null;

  const loaded = text.length;
  const total = pagination.totalCharacters;

  const remaining = Math.max(
    0,
    total - loaded
  );

  const progress =
    total === 0
      ? 100
      : Math.min(100, (loaded / total) * 100);

  const formatNumber = (value) =>
    Number(value).toLocaleString();

  const handleCopy = async () => {
    if (copying || disabled || loadingMore) {
      return;
    }

    setCopying(true);
    setCopyNotice("");
    setCopyError("");

    try {
      const copied = await copyText(text);

      setCopyNotice(
        `${formatNumber(copied)} characters copied`
      );

    } catch (error) {
      setCopyError(
        error.message || "Unable to copy text"
      );

    } finally {
      setCopying(false);
    }
  };

  const buttonClass =
    "rounded-lg border border-slate-700 px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-3">

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">

        <span className="text-slate-400">
          Text loaded
        </span>

        <strong className="text-indigo-300">
          {progress.toFixed(2)}%
        </strong>

      </div>

      <div
        role="progressbar"
        aria-label="Extracted text loaded"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-2 overflow-hidden rounded-full bg-slate-800"
      >
        <div
          className="h-full rounded-full bg-indigo-500 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-400">

        <span>
          {formatNumber(loaded)} / {formatNumber(total)}
        </span>

        <span>
          {formatNumber(remaining)} remaining
        </span>

      </div>

      {pagination.hasMore ? (
        <button
          type="button"
          disabled={disabled || loadingMore || copying}
          onClick={() => {
            setCopyNotice("");
            setCopyError("");
            onLoadMore();
          }}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loadingMore
            ? "Loading more text..."
            : "Load more text"}
        </button>
      ) : (
        <p
          role="status"
          className="rounded-lg bg-emerald-500/10 p-2.5 text-center text-xs text-emerald-400"
        >
          {total === 0
            ? "This selection contains no readable text"
            : "Complete text loaded"}
        </p>
      )}

      <button
        type="button"
        disabled={
          disabled ||
          copying ||
          loadingMore ||
          loaded === 0
        }
        onClick={handleCopy}
        className={`w-full ${buttonClass}`}
      >
        {copying
          ? "Copying..."
          : pagination.hasMore
            ? "Copy loaded text"
            : "Copy complete text"}
      </button>

      {copyNotice && (
        <p
          role="status"
          className="text-xs text-emerald-400"
        >
          {copyNotice}
        </p>
      )}

      {copyError && (
        <p
          role="alert"
          className="break-words text-xs text-red-400"
        >
          {copyError}
        </p>
      )}

    </div>
  );
}

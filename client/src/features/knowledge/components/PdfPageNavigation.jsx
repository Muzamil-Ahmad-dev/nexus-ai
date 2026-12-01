export default function PdfPageNavigation({
  pageCount,
  pageNumber,
  disabled = false,
  onPageChange,
}) {
  if (
    !Number.isInteger(pageCount) ||
    pageCount < 1
  ) {
    return null;
  }

  const buttonClass =
    "rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40";

  const handlePageChange = (event) => {
    const value = event.target.value;

    if (value === "all") {
      onPageChange(null);
      return;
    }

    const nextPage = Number(value);

    if (
      Number.isInteger(nextPage) &&
      nextPage >= 1 &&
      nextPage <= pageCount
    ) {
      onPageChange(nextPage);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-3">

      <label className="block space-y-2">

        <span className="text-xs font-medium text-slate-400">
          Select PDF page
        </span>

        <select
          value={pageNumber ?? "all"}
          disabled={disabled}
          onChange={handlePageChange}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500 disabled:opacity-40"
        >
          <option value="all">
            All document text
          </option>

          {Array.from(
            { length: pageCount },
            (_, index) => (
              <option
                key={index + 1}
                value={index + 1}
              >
                Page {index + 1}
              </option>
            )
          )}
        </select>

      </label>

      <div className="flex flex-wrap items-center justify-between gap-2">

        <button
          type="button"
          disabled={
            disabled ||
            pageNumber === null ||
            pageNumber <= 1
          }
          onClick={() =>
            onPageChange(pageNumber - 1)
          }
          className={buttonClass}
        >
          Previous
        </button>

        <span
          aria-live="polite"
          className="text-xs font-medium text-slate-400"
        >
          {pageNumber === null
            ? `All ${pageCount} pages`
            : `Page ${pageNumber} of ${pageCount}`}
        </span>

        <button
          type="button"
          disabled={
            disabled ||
            pageNumber === pageCount
          }
          onClick={() =>
            onPageChange(
              pageNumber === null
                ? 1
                : pageNumber + 1
            )
          }
          className={buttonClass}
        >
          Next
        </button>

      </div>

    </div>
  );
}

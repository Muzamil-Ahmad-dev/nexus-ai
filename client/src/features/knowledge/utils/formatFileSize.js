export const formatFileSize = (bytes) => {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "Unknown size";
  }

  if (bytes === 0) {
    return "0 B";
  }

  const units = ["B", "KiB", "MiB", "GiB", "TiB"];

  const index = Math.min(
    units.length - 1,
    Math.max(
      0,
      Math.floor(Math.log(bytes) / Math.log(1024))
    )
  );

  const size = bytes / Math.pow(1024, index);

  return `${Number(size.toFixed(2))} ${units[index]}`;
};

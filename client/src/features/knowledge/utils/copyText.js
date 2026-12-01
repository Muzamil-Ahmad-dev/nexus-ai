export const copyText = async (text) => {
  if (
    typeof text !== "string" ||
    text.length === 0
  ) {
    throw new Error("No text available to copy");
  }

  if (
    !window.isSecureContext ||
    !navigator.clipboard?.writeText
  ) {
    throw new Error(
      "Clipboard access is unavailable. Select and copy the text manually."
    );
  }

  await navigator.clipboard.writeText(text);

  return text.length;
};

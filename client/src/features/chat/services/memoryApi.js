
const API_URL = import.meta.env.VITE_API_URL;

export const summarizeMemory = async (
  messages,
  previousSummary = "",
  signal
) => {
  const response = await fetch(
    `${API_URL}/memory/summarize`,
    {
      method: "POST",

      credentials: "include",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        messages,
        previousSummary,
      }),

      signal,
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || "Failed to summarize memory"
    );
  }

  if (
    typeof data.summary !== "string" ||
    !data.summary.trim()
  ) {
    throw new Error("Invalid memory summary");
  }

  return data.summary;
};

import { apiRequest } from "../../../services/apiClient.js";

export const summarizeMemory = async (
  messages,
  previousSummary = "",
  signal
) => {
  const data = await apiRequest("/memory/summarize", {
    method: "POST",
    body: {
      messages,
      previousSummary,
    },
    signal,
  });

  if (
    typeof data.summary !== "string" ||
    !data.summary.trim()
  ) {
    throw new Error("Invalid memory summary");
  }

  return data.summary;
};

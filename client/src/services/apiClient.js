const API_URL = import.meta.env.VITE_API_URL;

export const buildApiUrl = (endpoint) => {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  return `${API_URL.replace(/\/+$/, "")}${endpoint}`;
};

export const apiRequest = async (endpoint, options = {}) => {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const {
    body,
    headers: customHeaders,
    ...requestOptions
  } = options;

  const headers = new Headers(customHeaders);

  headers.set("Accept", "application/json");

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    buildApiUrl(endpoint),
    {
      ...requestOptions,
      credentials: "include",
      headers,
      body:
        body !== undefined
          ? JSON.stringify(body)
          : undefined,
    }
  );

  let data;

  try {
    data = await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    const apiError = new Error("Invalid API response");

    apiError.status = response.status;

    throw apiError;
  }

  if (!response.ok || data?.success !== true) {
    const error = new Error(
      data?.errors?.[0]?.message ||
      data?.message ||
      "API request failed"
    );

    error.status = response.status;
    error.code = data?.code || "API_REQUEST_FAILED";
    error.details = data?.errors || [];

    throw error;
  }

  return data;
};

export const apiFetch = (endpoint, options = {}) => {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  return fetch(
    buildApiUrl(endpoint),
    {
      ...options,
      credentials: "include",
    }
  );
};

import {
  apiRequest,
  buildApiUrl,
} from "../../../services/apiClient.js";

import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

import {
  validateFile,
} from "../utils/validateFile.js";

export const getDocuments = (
  page = 1,
  limit = DOCUMENT_CONFIG.DEFAULT_PAGE_SIZE,
  signal
) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return apiRequest(`/documents?${params}`, {
    method: "GET",
    signal,
  });
};

export const getDocumentById = (
  documentId,
  signal
) => {
  return apiRequest(
    `/documents/${encodeURIComponent(documentId)}`,
    {
      method: "GET",
      signal,
    }
  );
};

export const deleteDocument = (
  documentId,
  signal
) => {
  return apiRequest(
    `/documents/${encodeURIComponent(documentId)}`,
    {
      method: "DELETE",
      signal,
    }
  );
};

export const uploadDocument = async (
  file,
  onProgress,
  signal
) => {
  const { mimeType } = validateFile(file);

  signal?.throwIfAborted();

  const url = buildApiUrl("/documents");

  const formData = new FormData();

  const uploadFile =
    file.type === mimeType
      ? file
      : new File([file], file.name, {
          type: mimeType,
          lastModified: file.lastModified,
        });

  formData.append("document", uploadFile);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    let settled = false;

    const cleanup = () => {
      signal?.removeEventListener("abort", handleAbort);
    };

    const finish = (callback, value) => {
      if (settled) return;

      settled = true;

      cleanup();

      callback(value);
    };

    const fail = (error) => {
      finish(reject, error);
    };

    const handleAbort = () => {
      xhr.abort();

      fail(
        new DOMException(
          "Upload cancelled",
          "AbortError"
        )
      );
    };

    const reportProgress = (progress) => {
      if (!settled && typeof onProgress === "function") {
        onProgress(progress);
      }
    };

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        reportProgress(
          Math.min(
            100,
            Math.round(
              (event.loaded / event.total) * 100
            )
          )
        );
      }
    };

    xhr.onload = () => {
      let data;

      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        const error = new Error(
          "Invalid upload response"
        );

        error.status = xhr.status;

        fail(error);

        return;
      }

      if (
        xhr.status < 200 ||
        xhr.status >= 300 ||
        data?.success !== true
      ) {
        const error = new Error(
          data?.errors?.[0]?.message ||
          data?.message ||
          "Document upload failed"
        );

        error.status = xhr.status;
        error.details = data?.errors || [];

        fail(error);

        return;
      }

      if (!data.document?._id) {
        fail(
          new Error("Invalid document response")
        );

        return;
      }

      reportProgress(100);

      finish(resolve, data);
    };

    xhr.onerror = () => {
      fail(
        new Error(
          "Network error. Unable to upload document."
        )
      );
    };

    xhr.ontimeout = () => {
      fail(
        new Error("Document upload timed out")
      );
    };

    xhr.onabort = () => {
      fail(
        new DOMException(
          "Upload cancelled",
          "AbortError"
        )
      );
    };

    try {
      xhr.open("POST", url, true);

      xhr.withCredentials = true;

      xhr.timeout = 120000;

      xhr.setRequestHeader(
        "Accept",
        "application/json"
      );

      signal?.addEventListener(
        "abort",
        handleAbort,
        { once: true }
      );

      if (signal?.aborted) {
        handleAbort();

        return;
      }

      reportProgress(0);

      xhr.send(formData);
    } catch (error) {
      fail(error);
    }
  });
};

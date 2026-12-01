import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import {
  getExtractedText,
  getExtractedPage,
} from "../services/extractionApi.js";

import {
  EXTRACTION_CONFIG,
} from "../config/extraction.config.js";

export const useExtractedText = (
  documentId,
  enabled = true,
  revision = null,
  pageNumber = null
) => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef(null);

  const requestText = useCallback(async (
    offset,
    signal
  ) => {
    const options = {
      offset,
      limit: EXTRACTION_CONFIG.PREVIEW_CHARACTER_LIMIT,
    };

    const data =
      pageNumber === null
        ? await getExtractedText(
            documentId,
            options,
            signal
          )
        : await getExtractedPage(
            documentId,
            pageNumber,
            options,
            signal
          );

    signal.throwIfAborted();

    const pagination = data.pagination;

    if (
      data.documentId !== documentId ||
      typeof data.text !== "string" ||
      !pagination ||
      pagination.offset !== offset ||
      pagination.returnedCharacters !== data.text.length ||
      !Number.isInteger(pagination.totalCharacters) ||
      pagination.totalCharacters < offset + data.text.length ||
      typeof pagination.hasMore !== "boolean" ||
      (
        pageNumber !== null &&
        data.pageNumber !== pageNumber
      )
    ) {
      throw new Error("Invalid extracted text response");
    }

    const end = offset + data.text.length;

    if (
      pagination.hasMore !==
        (end < pagination.totalCharacters) ||
      (
        pagination.hasMore &&
        (
          pagination.nextOffset !== end ||
          end <= offset
        )
      ) ||
      (
        !pagination.hasMore &&
        pagination.nextOffset !== null
      )
    ) {
      throw new Error("Invalid text pagination response");
    }

    return data;

  }, [documentId, pageNumber]);

  const loadText = useCallback(async () => {
    if (!documentId || !enabled) {
      return false;
    }

    requestRef.current?.abort();

    const controller = new AbortController();

    requestRef.current = controller;

    setLoading(true);
    setLoadingMore(false);
    setError("");
    setResult(null);

    try {
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(15000),
      ]);

      const data = await requestText(0, signal);

      if (requestRef.current !== controller) {
        return false;
      }

      setResult({
        documentId,
        revision,
        pageNumber,
        data,
      });

      return true;

    } catch (error) {
      if (
        !controller.signal.aborted &&
        requestRef.current === controller
      ) {
        setError(
          error.name === "TimeoutError"
            ? "Text preview request timed out."
            : error.message || "Unable to load text"
        );
      }

      return false;

    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }, [
    documentId,
    enabled,
    revision,
    pageNumber,
    requestText,
  ]);

  useEffect(() => {
    setResult(null);
    setError("");
    setLoadingMore(false);

    if (!documentId || !enabled) {
      setLoading(false);
      return;
    }

    void loadText();

    return () => {
      const controller = requestRef.current;

      requestRef.current = null;
      controller?.abort();
    };
  }, [loadText, documentId, enabled]);

  const currentResult =
    enabled &&
    result?.documentId === documentId &&
    result?.revision === revision &&
    result?.pageNumber === pageNumber
      ? result.data
      : null;

  const loadMoreText = async () => {
    if (
      !enabled ||
      !currentResult ||
      error ||
      requestRef.current ||
      !currentResult.pagination.hasMore
    ) {
      return false;
    }

    const previous = currentResult;
    const offset = previous.pagination.nextOffset;

    if (offset !== previous.text.length) {
      setError("Text offset mismatch. Refresh the preview.");
      return false;
    }

    const controller = new AbortController();

    requestRef.current = controller;

    setLoadingMore(true);
    setError("");

    try {
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(15000),
      ]);

      const data = await requestText(offset, signal);

      if (requestRef.current !== controller) {
        return false;
      }

      if (
        data.pagination.totalCharacters !==
          previous.pagination.totalCharacters ||
        data.extractionVersion !== previous.extractionVersion ||
        !data.updatedAt ||
        !previous.updatedAt ||
        data.updatedAt !== previous.updatedAt
      ) {
        throw new Error(
          "Extracted text has changed. Refresh the preview."
        );
      }

      const combinedText = previous.text + data.text;

      setResult({
        documentId,
        revision,
        pageNumber,
        data: {
          ...data,
          text: combinedText,
          pagination: {
            ...data.pagination,
            offset: 0,
            returnedCharacters: combinedText.length,
          },
        },
      });

      return true;

    } catch (error) {
      if (
        !controller.signal.aborted &&
        requestRef.current === controller
      ) {
        setError(
          error.name === "TimeoutError"
            ? "Loading additional text timed out."
            : error.message || "Unable to load more text"
        );
      }

      return false;

    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoadingMore(false);
      }
    }
  };

  return {
    text: currentResult?.text ?? "",
    pagination: currentResult?.pagination ?? null,
    metadata: currentResult,
    loading: enabled && loading,
    loadingMore: enabled && loadingMore,
    error: enabled ? error : "",
    refreshText: loadText,
    loadMoreText,
  };
};

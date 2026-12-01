import {
  extractDocument,
  retryDocumentExtraction,
} from "../services/extractionApi.js";

import {
  EXTRACTION_CONFIG,
} from "../config/extraction.config.js";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

import {
  getDocuments,
  getDocumentById,
  uploadDocument,
  deleteDocument,
} from "../services/documentApi.js";

import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

import {
  validateFile,
} from "../utils/validateFile.js";

const EMPTY_PAGINATION = {
  page: 1,
  limit: DOCUMENT_CONFIG.DEFAULT_PAGE_SIZE,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
};

const mergeDocuments = (existing, incoming) => {
  const documents = new Map();

  for (const document of [...existing, ...incoming]) {
    documents.set(document._id, document);
  }

  return Array.from(documents.values());
};

export const useDocuments = () => {
  const [documents, setDocuments] = useState([]);

  const [pagination, setPagination] = useState(
    EMPTY_PAGINATION
  );

  const [selectedDocument, setSelectedDocument] =
    useState(null);

  const [selectedFile, setSelectedFile] =
    useState(null);

  const [listLoading, setListLoading] =
    useState(true);

  const [operation, setOperation] = useState(null);

  const [uploadProgress, setUploadProgress] =
    useState(0);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const mountedRef = useRef(false);

  const operationRef = useRef(null);

  const listRequestRef = useRef(null);

  const fetchDocuments = useCallback(
    async (page = 1, append = false) => {
      listRequestRef.current?.abort();

      const controller = new AbortController();

      listRequestRef.current = controller;

      setListLoading(true);

      try {
        const data = await getDocuments(
          page,
          DOCUMENT_CONFIG.DEFAULT_PAGE_SIZE,
          controller.signal
        );

        controller.signal.throwIfAborted();

        if (!mountedRef.current) return false;

        setDocuments((previous) =>
          append
            ? mergeDocuments(previous, data.documents)
            : data.documents
        );

        setSelectedDocument((previous) => {
          if (!previous) return null;

          return data.documents.find(
            (item) => item._id === previous._id
          ) ?? previous;
        });

        setPagination(data.pagination);

        return true;
      } catch (error) {
        if (
          error.name !== "AbortError" &&
          mountedRef.current
        ) {
          setError(error.message);
        }

        return false;
      } finally {
        if (
          listRequestRef.current === controller
        ) {
          listRequestRef.current = null;

          if (mountedRef.current) {
            setListLoading(false);
          }
        }
      }
    },
    []
  );

  useEffect(() => {
    mountedRef.current = true;

    fetchDocuments();

    return () => {
      mountedRef.current = false;

      listRequestRef.current?.abort();

      operationRef.current?.controller.abort();

      operationRef.current = null;
    };
  }, [fetchDocuments]);

  const runOperation = async (type, callback) => {
    if (
      operationRef.current ||
      listRequestRef.current ||
      !mountedRef.current
    ) {
      return false;
    }

    const controller = new AbortController();

    const currentOperation = {
      type,
      controller,
    };

    operationRef.current = currentOperation;

    setOperation(type);

    setError("");

    setNotice("");

    try {
      await callback(controller.signal);

      return true;
    } catch (error) {
      if (mountedRef.current) {
        if (error.name === "AbortError") {
          setNotice(
            type === "upload"
              ? "Upload cancelled. Refresh to confirm saved documents."
              : "Operation cancelled"
          );
        } else {
          setError(error.message);
        }
      }

      return false;
    } finally {
      if (
        operationRef.current === currentOperation
      ) {
        operationRef.current = null;

        if (mountedRef.current) {
          setOperation(null);
        }
      }
    }
  };

  const refreshDocuments = async () => {
    if (operationRef.current) return false;

    setError("");

    return fetchDocuments(1);
  };

  const loadMoreDocuments = async () => {
    if (
      operationRef.current ||
      listRequestRef.current ||
      !pagination.hasNextPage
    ) {
      return false;
    }

    setError("");

    return fetchDocuments(
      pagination.page + 1,
      true
    );
  };

  const selectFile = (file) => {
    if (operationRef.current) return false;

    setError("");

    setNotice("");

    setUploadProgress(0);

    try {
      validateFile(file);

      setSelectedFile(file);

      return true;
    } catch (error) {
      setSelectedFile(null);

      setError(error.message);

      return false;
    }
  };

  const clearSelectedFile = () => {
    if (operationRef.current) return;

    setSelectedFile(null);

    setUploadProgress(0);

    setError("");

    setNotice("");
  };

  const uploadSelectedFile = async () => {
    if (
      operationRef.current ||
      listRequestRef.current
    ) {
      return false;
    }

    if (!selectedFile) {
      setError("Please select a document");

      return false;
    }

    if (
      pagination.total >=
      DOCUMENT_CONFIG.MAX_DOCUMENTS_PER_USER
    ) {
      setError("Maximum document limit reached");

      return false;
    }

    const file = selectedFile;

    return runOperation(
      "upload",
      async (signal) => {
        setUploadProgress(0);

        const data = await uploadDocument(
          file,
          (progress) => {
            if (
              mountedRef.current &&
              !signal.aborted
            ) {
              setUploadProgress(progress);
            }
          },
          signal
        );

        signal.throwIfAborted();

        if (!mountedRef.current) return;

        setSelectedDocument(data.document);

        setSelectedFile(null);

        setUploadProgress(100);

        setNotice(
          "Document uploaded successfully"
        );

        await fetchDocuments(1);
      }
    );
  };

  const cancelUpload = () => {
    if (
      operationRef.current?.type === "upload"
    ) {
      operationRef.current.controller.abort();
    }
  };

  const selectDocument = async (documentId) => {
    return runOperation(
      "details",
      async (signal) => {
        const data = await getDocumentById(
          documentId,
          signal
        );

        signal.throwIfAborted();

        if (mountedRef.current) {
          setSelectedDocument(data.document);
        }
      }
    );
  };

  const closeDocument = () => {
    if (operationRef.current) return;

    setSelectedDocument(null);
  };

  const removeDocument = async (documentId) => {
    return runOperation(
      "delete",
      async (signal) => {
        await deleteDocument(
          documentId,
          signal
        );

        signal.throwIfAborted();

        if (!mountedRef.current) return;

        setDocuments((previous) =>
          previous.filter(
            (document) =>
              document._id !== documentId
          )
        );

        setSelectedDocument((previous) =>
          previous?._id === documentId
            ? null
            : previous
        );

        setNotice(
          "Document deleted successfully"
        );

        await fetchDocuments(1);
      }
    );
  };

  const syncDocument = (document) => {
    if (!mountedRef.current || !document?._id) {
      return;
    }

    setDocuments((previous) =>
      previous.map((item) =>
        item._id === document._id
          ? document
          : item
      )
    );

    setSelectedDocument((previous) =>
      previous?._id === document._id
        ? document
        : previous
    );
  };

  const processSelectedDocument = async (
    action = "extract"
  ) => {
    if (
      operationRef.current ||
      listRequestRef.current ||
      !mountedRef.current
    ) {
      return false;
    }

    if (!selectedDocument?._id) {
      setError("Please select a document");
      return false;
    }

    const documentId = selectedDocument._id;
    const status = selectedDocument.status;
    const STATUS = EXTRACTION_CONFIG.STATUS;

    const allowed =
      (action === "extract" &&
        status === STATUS.UPLOADED) ||
      (action === "retry" &&
        status === STATUS.FAILED) ||
      (action === "reextract" &&
        status === STATUS.READY);

    if (!allowed) {
      setError(
        "This extraction action is not available for the current document"
      );

      return false;
    }

    return runOperation(
      action,
      async (signal) => {
        try {
          const data =
            action === "retry"
              ? await retryDocumentExtraction(
                  documentId,
                  signal
                )
              : await extractDocument(
                  documentId,
                  {
                    force: action === "reextract",
                  },
                  signal
                );

          signal.throwIfAborted();

          if (!mountedRef.current) return;

          if (
            data.document?._id !== documentId ||
            data.document.status !== STATUS.READY
          ) {
            throw new Error(
              "Invalid extraction response"
            );
          }

          syncDocument(data.document);

          setNotice(
            action === "retry"
              ? "Document extraction retry completed"
              : action === "reextract"
                ? "Document re-extracted successfully"
                : "Document text extracted successfully"
          );

        } catch (error) {
          if (
            mountedRef.current &&
            !signal.aborted
          ) {
            try {
              const latest = await getDocumentById(
                documentId,
                AbortSignal.any([
                  signal,
                  AbortSignal.timeout(10000),
                ])
              );

              signal.throwIfAborted();

              syncDocument(latest.document);

            } catch {
              // Preserve the original extraction error.
            }
          }

          if (error.name === "TimeoutError") {
            throw new Error(
              "Extraction request timed out. Refresh the document to confirm its current status."
            );
          }

          throw error;
        }
      }
    );
  };

  const extractSelectedDocument = () =>
    processSelectedDocument("extract");

  const retrySelectedDocument = () =>
    processSelectedDocument("retry");

  const reextractSelectedDocument = () =>
    processSelectedDocument("reextract");

  const refreshSelectedDocument = async () => {
    if (!selectedDocument?._id) {
      return false;
    }

    const documentId = selectedDocument._id;

    return runOperation(
      "refresh-document",
      async (signal) => {
        const data = await getDocumentById(
          documentId,
          signal
        );

        signal.throwIfAborted();

        syncDocument(data.document);
      }
    );
  };

  const clearMessages = () => {
    setError("");

    setNotice("");
  };

  return {
    documents,
    pagination,
    selectedDocument,
    selectedFile,

    listLoading,
    operation,

    busy: listLoading || operation !== null,

    uploading: operation === "upload",

    uploadProgress,

    error,
    notice,

    refreshDocuments,
    loadMoreDocuments,

    selectFile,
    clearSelectedFile,

    uploadSelectedFile,
    cancelUpload,

    selectDocument,
    closeDocument,
    removeDocument,

    extractSelectedDocument,
    retrySelectedDocument,
    reextractSelectedDocument,
    refreshSelectedDocument,

    processing: [
      "extract",
      "retry",
      "reextract",
    ].includes(operation),

    clearMessages,
  };
};

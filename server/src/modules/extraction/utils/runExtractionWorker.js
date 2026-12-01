import { Worker } from "node:worker_threads";

import {
  runPdfExtractionProcess,
} from "./runPdfExtractionProcess.js";

import {
  EXTRACTION_CONFIG,
} from "../../../config/extraction.config.js";

import {
  DOCUMENT_CONFIG,
} from "../../../config/document.config.js";

import {
  ExtractionError,
} from "./extractionError.js";

let activeWorkers = 0;

export const getActiveExtractionCount = () =>
  activeWorkers;

export const runExtractionWorker = async (
  buffer,
  extension,
  {
    timeoutMs = EXTRACTION_CONFIG.PROCESSING_TIMEOUT_MS,
  } = {}
) => {
  if (!Buffer.isBuffer(buffer)) {
    throw new ExtractionError(
      "Invalid document buffer",
      "INVALID_BUFFER"
    );
  }

  if (buffer.length === 0) {
    throw new ExtractionError(
      "Document is empty",
      "EMPTY_DOCUMENT"
    );
  }

  if (buffer.length > DOCUMENT_CONFIG.MAX_FILE_SIZE) {
    throw new ExtractionError(
      "Document exceeds file size limit",
      "FILE_SIZE_LIMIT_EXCEEDED",
      413
    );
  }

  if (
    !EXTRACTION_CONFIG.SUPPORTED_EXTENSIONS.includes(
      extension
    )
  ) {
    throw new ExtractionError(
      "Unsupported document extension",
      "UNSUPPORTED_EXTENSION",
      415
    );
  }

  if (
    !Number.isInteger(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > EXTRACTION_CONFIG.PROCESSING_TIMEOUT_MS
  ) {
    throw new ExtractionError(
      "Invalid extraction timeout",
      "INVALID_TIMEOUT",
      400
    );
  }

  if (
    activeWorkers >=
    EXTRACTION_CONFIG.MAX_CONCURRENT_EXTRACTIONS
  ) {
    throw new ExtractionError(
      "Extraction capacity reached. Please try again.",
      "EXTRACTION_BUSY",
      503
    );
  }

  activeWorkers++;

  let worker;
  let timer;

  try {
    if (extension === ".pdf") {
      return await runPdfExtractionProcess(
        buffer,
        timeoutMs
      );
    }

    const bytes = Uint8Array.from(buffer);

    worker = new Worker(
      new URL(
        "../workers/extraction.worker.js",
        import.meta.url
      ),
      {
        workerData: {
          extension,
          bytes,
        },

        transferList: [bytes.buffer],

        execArgv: [],

        resourceLimits: {
          maxOldGenerationSizeMb: 256,
          maxYoungGenerationSizeMb: 32,
          stackSizeMb: 4,
        },
      }
    );

    return await new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        reject(
          new ExtractionError(
            "Document extraction timed out",
            "EXTRACTION_TIMEOUT",
            504
          )
        );
      }, timeoutMs);

      worker.once("message", message => {
        if (message?.success === true && message.result) {
          resolve(message.result);
          return;
        }

        if (message?.success === false && message.error) {
          reject(
            new ExtractionError(
              message.error.message,
              message.error.code,
              message.error.statusCode
            )
          );

          return;
        }

        reject(
          new ExtractionError(
            "Invalid extraction worker response",
            "INVALID_WORKER_RESPONSE",
            500
          )
        );
      });

      worker.once("error", () => {
        reject(
          new ExtractionError(
            "Extraction worker failed",
            "WORKER_FAILED",
            500
          )
        );
      });

      worker.once("exit", () => {
        reject(
          new ExtractionError(
            "Extraction worker exited before returning a result",
            "WORKER_EXITED",
            500
          )
        );
      });
    });

  } finally {
    clearTimeout(timer);

    try {
      if (worker) {
        await worker.terminate();
      }
    } finally {
      activeWorkers--;
    }
  }
};

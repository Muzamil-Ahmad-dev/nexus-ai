import {
  parentPort,
  workerData,
} from "node:worker_threads";

import {
  ExtractionError,
} from "../utils/extractionError.js";

import {
  extractTxtText,
} from "../utils/extractTxtText.js";

const run = async () => {
  try {
    const { extension, bytes } = workerData;

    const buffer = Buffer.from(bytes);

    let result;

    if (extension === ".txt") {
      result = extractTxtText(buffer);

    } else if (extension === ".pdf") {
      const { extractPdfText } = await import(
        "../utils/extractPdfText.js"
      );

      result = await extractPdfText(buffer);

    } else {
      throw new ExtractionError(
        "Unsupported document extension",
        "UNSUPPORTED_EXTENSION",
        415
      );
    }

    parentPort.postMessage({
      success: true,
      result,
    });

  } catch (error) {
    const known = error instanceof ExtractionError;

    parentPort.postMessage({
      success: false,

      error: {
        message: known
          ? error.message
          : "Document extraction failed",

        code: known
          ? error.code
          : "EXTRACTION_FAILED",

        statusCode: known
          ? error.statusCode
          : 500,
      },
    });
  }
};

await run();

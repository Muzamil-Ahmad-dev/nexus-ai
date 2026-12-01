import {
  extractPdfText,
} from "../utils/extractPdfText.js";

import {
  ExtractionError,
} from "../utils/extractionError.js";

process.once("message", async (message) => {
  let response;

  try {
    const buffer = Buffer.from(message.bytes);

    const result = await extractPdfText(buffer);

    response = {
      success: true,
      result,
    };

  } catch (error) {
    const known = error instanceof ExtractionError;

    response = {
      success: false,
      error: {
        message: known
          ? error.message
          : "PDF extraction failed",

        code: known
          ? error.code
          : "EXTRACTION_FAILED",

        statusCode: known
          ? error.statusCode
          : 500,
      },
    };
  }

  process.send(response, (error) => {
    if (error) {
      process.exitCode = 1;
    }

    if (process.connected) {
      process.disconnect();
    }
  });
});

process.on("disconnect", () => {
  process.exit(process.exitCode || 0);
});

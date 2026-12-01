import { PDFParse } from "pdf-parse";

import {
  EXTRACTION_CONFIG,
} from "../../../config/extraction.config.js";

import {
  DOCUMENT_CONFIG,
} from "../../../config/document.config.js";

import {
  ExtractionError,
} from "./extractionError.js";

export const extractPdfText = async (buffer) => {
  const startedAt = performance.now();

  if (!Buffer.isBuffer(buffer)) {
    throw new ExtractionError(
      "Invalid document buffer",
      "INVALID_BUFFER"
    );
  }

  if (buffer.length === 0) {
    throw new ExtractionError(
      "PDF document is empty",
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
    !/^%PDF-\d\.\d$/.test(
      buffer.subarray(0, 8).toString("latin1")
    )
  ) {
    throw new ExtractionError(
      "Invalid PDF signature",
      "INVALID_PDF",
      415
    );
  }

  let parser;

  try {
    parser = new PDFParse({
      data: new Uint8Array(buffer),
    });

    const info = await parser.getInfo();

    const pageCount = info.total;

    if (
      !Number.isInteger(pageCount) ||
      pageCount < 1
    ) {
      throw new ExtractionError(
        "Invalid PDF page count",
        "INVALID_PAGE_COUNT"
      );
    }

    if (
      pageCount > EXTRACTION_CONFIG.MAX_PDF_PAGES
    ) {
      throw new ExtractionError(
        "PDF exceeds maximum page limit",
        "PAGE_LIMIT_EXCEEDED",
        413
      );
    }

    const pages = [];

    let characterCount = 0;

    const batchSize = 10;

    for (
      let start = 1;
      start <= pageCount;
      start += batchSize
    ) {
      const end = Math.min(
        start + batchSize - 1,
        pageCount
      );

      const requestedPages = Array.from(
        { length: end - start + 1 },
        (_, index) => start + index
      );

      const result = await parser.getText({
        partial: requestedPages,
      });

      if (
        !Array.isArray(result.pages) ||
        result.pages.length !== requestedPages.length
      ) {
        throw new ExtractionError(
          "Incomplete PDF extraction",
          "INCOMPLETE_EXTRACTION"
        );
      }

      for (const pageNumber of requestedPages) {
        const page = result.pages.find(
          item => item.num === pageNumber
        );

        if (!page || typeof page.text !== "string") {
          throw new ExtractionError(
            "Invalid extracted page",
            "INVALID_PAGE_RESULT"
          );
        }

        const text = page.text;

        characterCount += text.length;

        if (pages.length > 0) {
          characterCount += 2;
        }

        if (
          characterCount >
          EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS
        ) {
          throw new ExtractionError(
            "Extracted text exceeds character limit",
            "CHARACTER_LIMIT_EXCEEDED",
            413
          );
        }

        pages.push({
          pageNumber,
          text,
        });
      }
    }

    const text = pages
      .map(page => page.text)
      .join("\n\n");

    if (text.trim().length === 0) {
      throw new ExtractionError(
        "No readable text found. Scanned PDFs may require OCR.",
        "NO_READABLE_TEXT"
      );
    }

    return {
      text,
      pages,
      pageCount,
      characterCount: text.length,
      extractionDurationMs: Math.round(
        performance.now() - startedAt
      ),
    };

  } catch (error) {
    if (error instanceof ExtractionError) {
      throw error;
    }

    if (error.name === "PasswordException") {
      throw new ExtractionError(
        "Password-protected PDFs are not supported",
        "PASSWORD_PROTECTED_PDF"
      );
    }

    throw new ExtractionError(
      "Unable to extract text from PDF",
      "PDF_PARSE_FAILED"
    );

  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
};

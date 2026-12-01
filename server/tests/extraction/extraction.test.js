import test from "node:test";
import assert from "node:assert/strict";

import {
  createTestPdf,
} from "./createTestPdf.js";

import {
  EXTRACTION_CONFIG,
} from "../../src/config/extraction.config.js";

import {
  runExtractionWorker,
  getActiveExtractionCount,
} from "../../src/modules/extraction/utils/runExtractionWorker.js";

import {
  normalizeExtractionResult,
} from "../../src/modules/extraction/utils/normalizeExtractionResult.js";

const extract = async (buffer, extension = ".pdf") => {
  const raw = await runExtractionWorker(
    buffer,
    extension
  );

  return normalizeExtractionResult(
    raw,
    extension
  );
};

test("Single page PDF extraction", async () => {
  const result = await extract(
    createTestPdf(["Nexus AI"])
  );

  assert.equal(result.text, "Nexus AI");
  assert.equal(result.pageCount, 1);
  assert.equal(getActiveExtractionCount(), 0);
});

test("Multiple PDF pages preserve source order", async () => {
  const result = await extract(
    createTestPdf([
      "First page",
      "Second page",
      "Third page",
    ])
  );

  assert.equal(result.pageCount, 3);

  assert.deepEqual(
    result.pages.map(page => page.pageNumber),
    [1, 2, 3]
  );

  assert.equal(
    result.text,
    "First page\n\nSecond page\n\nThird page"
  );
});

test("Blank middle page remains available", async () => {
  const result = await extract(
    createTestPdf([
      "First page",
      "",
      "Third page",
    ])
  );

  assert.equal(result.pageCount, 3);
  assert.equal(result.pages[1].pageNumber, 2);
  assert.equal(result.pages[1].text, "");
});

test("Entirely blank PDF is rejected", async () => {
  await assert.rejects(
    () => extract(createTestPdf(["", ""])),
    error => error.code === "NO_READABLE_TEXT"
  );

  assert.equal(getActiveExtractionCount(), 0);
});

test("Exact PDF page limit is accepted", async () => {
  const count = EXTRACTION_CONFIG.MAX_PDF_PAGES;

  const result = await extract(
    createTestPdf(
      Array.from(
        {length: count},
        (_, index) => `Page ${index + 1}`
      )
    )
  );

  assert.equal(result.pageCount, count);

  assert.equal(
    result.pages[count - 1].text,
    `Page ${count}`
  );

  assert.equal(getActiveExtractionCount(), 0);
});

test("PDF above page limit is rejected", async () => {
  const count =
    EXTRACTION_CONFIG.MAX_PDF_PAGES + 1;

  await assert.rejects(
    () => extract(
      createTestPdf(
        Array.from(
          {length: count},
          () => "Test page"
        )
      )
    ),
    error => error.code === "PAGE_LIMIT_EXCEEDED"
  );

  assert.equal(getActiveExtractionCount(), 0);
});

test("TXT normalization preserves Unicode", async () => {
  const result = await extract(
    Buffer.from("  Cafe\u0301 \u{1F680}\r\n"),
    ".txt"
  );

  assert.equal(
    result.text,
    "Caf\u00E9 \u{1F680}"
  );

  assert.equal(result.pageCount, 0);
});

test("TXT above character limit is rejected", async () => {
  await assert.rejects(
    () => extract(
      Buffer.from(
        "A".repeat(
          EXTRACTION_CONFIG.MAX_EXTRACTED_CHARACTERS + 1
        )
      ),
      ".txt"
    ),
    error => error.code === "CHARACTER_LIMIT_EXCEEDED"
  );

  assert.equal(getActiveExtractionCount(), 0);
});

test("PDF timeout releases extraction slot", async () => {
  await assert.rejects(
    () => runExtractionWorker(
      createTestPdf(["Timeout test"]),
      ".pdf",
      {timeoutMs: 1}
    ),
    error => error.code === "EXTRACTION_TIMEOUT"
  );

  assert.equal(getActiveExtractionCount(), 0);
});

test("PDF extraction recovers after timeout", async () => {
  const result = await extract(
    createTestPdf(["Recovery successful"])
  );

  assert.equal(
    result.text,
    "Recovery successful"
  );

  assert.equal(getActiveExtractionCount(), 0);
});

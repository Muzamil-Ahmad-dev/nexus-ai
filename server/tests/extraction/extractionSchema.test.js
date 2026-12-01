import test from "node:test";
import assert from "node:assert/strict";

import {
  extractionParamsSchema,
  extractionBodySchema,
  retryBodySchema,
  extractedTextQuerySchema,
  extractedPageParamsSchema,
} from "../../src/schemas/extraction.schema.js";

const id = "507f1f77bcf86cd799439011";

test("Valid extraction document ID", () => {
  assert.equal(
    extractionParamsSchema.parse({ id }).id,
    id
  );
});

test("Invalid extraction document ID rejected", () => {
  assert.equal(
    extractionParamsSchema.safeParse({
      id: "invalid",
    }).success,
    false
  );
});

test("Extraction body defaults to force false", () => {
  assert.deepEqual(
    extractionBodySchema.parse(undefined),
    { force: false }
  );

  assert.deepEqual(
    extractionBodySchema.parse({}),
    { force: false }
  );
});

test("Forced extraction is supported", () => {
  assert.equal(
    extractionBodySchema.parse({
      force: true,
    }).force,
    true
  );
});

test("Non-boolean force rejected", () => {
  for (const force of ["true", 1, null, []]) {
    assert.equal(
      extractionBodySchema.safeParse({
        force,
      }).success,
      false
    );
  }
});

test("Unknown extraction fields rejected", () => {
  assert.equal(
    extractionBodySchema.safeParse({
      force: true,
      userId: id,
    }).success,
    false
  );
});

test("Retry accepts an empty body", () => {
  assert.deepEqual(
    retryBodySchema.parse(undefined),
    {}
  );

  assert.deepEqual(
    retryBodySchema.parse({}),
    {}
  );
});

test("Retry rejects unsupported options", () => {
  assert.equal(
    retryBodySchema.safeParse({
      force: true,
    }).success,
    false
  );
});

test("Text pagination defaults", () => {
  assert.deepEqual(
    extractedTextQuerySchema.parse({}),
    {
      offset: 0,
      limit: 10000,
    }
  );
});

test("Text pagination converts query strings", () => {
  assert.deepEqual(
    extractedTextQuerySchema.parse({
      offset: "10000",
      limit: "20000",
    }),
    {
      offset: 10000,
      limit: 20000,
    }
  );
});

test("Invalid text pagination rejected", () => {
  const invalidQueries = [
    { offset: "-1" },
    { offset: "1.5" },
    { offset: "2000001" },
    { limit: "0" },
    { limit: "20001" },
    { limit: "abc" },
    { limit: "1.5" },
    { userId: id },
  ];

  for (const query of invalidQueries) {
    assert.equal(
      extractedTextQuerySchema.safeParse(query).success,
      false
    );
  }
});

test("Valid PDF page number accepted", () => {
  assert.deepEqual(
    extractedPageParamsSchema.parse({
      id,
      pageNumber: "500",
    }),
    {
      id,
      pageNumber: 500,
    }
  );
});

test("Invalid PDF page numbers rejected", () => {
  for (const pageNumber of [
    "0",
    "-1",
    "501",
    "1.5",
    "abc",
  ]) {
    assert.equal(
      extractedPageParamsSchema.safeParse({
        id,
        pageNumber,
      }).success,
      false
    );
  }
});

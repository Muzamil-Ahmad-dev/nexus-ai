import test from "node:test";
import assert from "node:assert/strict";

import {
  extractedTextQuerySchema,
  extractedPageParamsSchema,
} from "../../src/schemas/extraction.schema.js";

const id = "507f1f77bcf86cd799439011";

const invalidValues = [
  "",
  " ",
  "0x10",
  "1e2",
  "1.5",
  "+1",
  "-1",
  " 10 ",
  ["10"],
  ["10", "20"],
  null,
  true,
  {},
];

test("Strict offset rejects ambiguous values", () => {
  for (const offset of invalidValues) {
    assert.equal(
      extractedTextQuerySchema.safeParse({
        offset,
      }).success,
      false
    );
  }
});

test("Strict limit rejects ambiguous values", () => {
  for (const limit of invalidValues) {
    assert.equal(
      extractedTextQuerySchema.safeParse({
        limit,
      }).success,
      false
    );
  }
});

test("Strict page number rejects ambiguous values", () => {
  for (const pageNumber of invalidValues) {
    assert.equal(
      extractedPageParamsSchema.safeParse({
        id,
        pageNumber,
      }).success,
      false
    );
  }
});

test("Valid decimal query strings remain supported", () => {
  assert.deepEqual(
    extractedTextQuerySchema.parse({
      offset: "10",
      limit: "100",
    }),
    {
      offset: 10,
      limit: 100,
    }
  );
});

test("Default pagination remains supported", () => {
  assert.deepEqual(
    extractedTextQuerySchema.parse({}),
    {
      offset: 0,
      limit: 10000,
    }
  );
});

test("Valid PDF page number remains supported", () => {
  assert.equal(
    extractedPageParamsSchema.parse({
      id,
      pageNumber: "5",
    }).pageNumber,
    5
  );
});

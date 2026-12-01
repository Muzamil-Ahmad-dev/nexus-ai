import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import DocumentText from
  "../../src/modules/extraction/documentText.model.js";

const createDocument = (overrides = {}) =>
  new DocumentText({
    documentId: new mongoose.Types.ObjectId(),
    userId: new mongoose.Types.ObjectId(),
    sourceChecksum: "a".repeat(64),
    text: "Nexus AI",
    pages: [],
    pageCount: 0,
    characterCount: 8,
    extractionDurationMs: 10,
    ...overrides,
  });

test("Valid TXT model", async () => {
  await createDocument().validate();
});

test("Valid PDF model", async () => {
  await createDocument({
    pages: [
      {pageNumber: 1, text: "Nexus AI"},
    ],
    pageCount: 1,
  }).validate();
});

test("Null pages rejected safely", async () => {
  await assert.rejects(
    () => createDocument({
      pages: null,
    }).validate(),
    error =>
      error.name === "ValidationError" &&
      Boolean(error.errors.pages)
  );
});

test("Null page rejected safely", async () => {
  await assert.rejects(
    () => createDocument({
      pages: [null],
      pageCount: 1,
    }).validate(),
    error => error.name === "ValidationError"
  );
});

test("Mismatched page text rejected", async () => {
  await assert.rejects(
    () => createDocument({
      pages: [
        {pageNumber: 1, text: "Different text"},
      ],
      pageCount: 1,
    }).validate(),
    error =>
      error.name === "ValidationError" &&
      Boolean(error.errors.text)
  );
});

test("Incorrect character count rejected", async () => {
  await assert.rejects(
    () => createDocument({
      characterCount: 999,
    }).validate(),
    error =>
      error.name === "ValidationError" &&
      Boolean(error.errors.characterCount)
  );
});

test("Incorrect page count rejected", async () => {
  await assert.rejects(
    () => createDocument({
      pageCount: 5,
    }).validate(),
    error =>
      error.name === "ValidationError" &&
      Boolean(error.errors.pageCount)
  );
});

test("Blank PDF page preserved", async () => {
  const text = "First\n\n\n\nThird";

  await createDocument({
    text,
    characterCount: text.length,
    pageCount: 3,
    pages: [
      {pageNumber: 1, text: "First"},
      {pageNumber: 2, text: ""},
      {pageNumber: 3, text: "Third"},
    ],
  }).validate();
});

test("Page separators count toward character limit", async () => {
  const pageText = "A".repeat(1000000);

  await assert.rejects(
    () => createDocument({
      pageCount: 2,
      pages: [
        {pageNumber: 1, text: pageText},
        {pageNumber: 2, text: pageText},
      ],
    }).validate(),
    error =>
      error.name === "ValidationError" &&
      Boolean(error.errors.pages)
  );
});

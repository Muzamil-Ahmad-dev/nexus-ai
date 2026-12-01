import test from "node:test";
import assert from "node:assert/strict";

import {
  paginateText,
} from "../../src/modules/extraction/utils/paginateText.js";

test("Default pagination returns short text", () => {
  const result = paginateText("Nexus AI");

  assert.equal(result.text, "Nexus AI");
  assert.equal(result.pagination.hasMore, false);
  assert.equal(result.pagination.nextOffset, null);
});

test("First text segment", () => {
  const result = paginateText("ABCDEFGHIJ", 0, 4);

  assert.equal(result.text, "ABCD");
  assert.equal(result.pagination.nextOffset, 4);
  assert.equal(result.pagination.hasMore, true);
});

test("Next text segment", () => {
  const result = paginateText("ABCDEFGHIJ", 4, 4);

  assert.equal(result.text, "EFGH");
  assert.equal(result.pagination.nextOffset, 8);
});

test("Last text segment", () => {
  const result = paginateText("ABCDEFGHIJ", 8, 4);

  assert.equal(result.text, "IJ");
  assert.equal(result.pagination.hasMore, false);
  assert.equal(result.pagination.nextOffset, null);
});

test("Empty PDF page is supported", () => {
  const result = paginateText("");

  assert.equal(result.text, "");
  assert.equal(result.pagination.totalCharacters, 0);
});

test("Offset at end returns empty text", () => {
  const result = paginateText("ABC", 3, 5);

  assert.equal(result.text, "");
  assert.equal(result.pagination.hasMore, false);
});

test("Invalid pagination rejected", () => {
  for (const [offset, limit] of [
    [-1, 10],
    [4, 10],
    [0, 0],
    [0, 20001],
    [0.5, 10],
    [0, 1.5],
  ]) {
    assert.throws(
      () => paginateText("ABC", offset, limit),
      error => error.statusCode === 400
    );
  }
});

test("Unicode character is not split at end", () => {
  const emoji = String.fromCodePoint(0x1F600);
  const text = `A${emoji}B`;

  const result = paginateText(text, 0, 2);

  assert.equal(result.text, "A");
  assert.equal(result.pagination.nextOffset, 1);
});

test("Unicode character is preserved with limit one", () => {
  const emoji = String.fromCodePoint(0x1F600);

  const result = paginateText(emoji, 0, 1);

  assert.equal(result.text, emoji);
  assert.equal(result.pagination.returnedCharacters, 2);
});

test("Offset inside surrogate pair is rejected", () => {
  const emoji = String.fromCodePoint(0x1F600);

  assert.throws(
    () => paginateText(emoji, 1, 10),
    error => error.code === "INVALID_TEXT_OFFSET"
  );
});

test("Complete pagination reconstructs original text", () => {
  const emoji = String.fromCodePoint(0x1F600);
  const original = `Nexus ${emoji} AI ${emoji} Test`;

  let offset = 0;
  let reconstructed = "";

  do {
    const result = paginateText(original, offset, 3);

    reconstructed += result.text;
    offset = result.pagination.nextOffset;

  } while (offset !== null);

  assert.equal(reconstructed, original);
});

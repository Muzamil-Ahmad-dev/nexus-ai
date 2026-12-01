import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizeText,
} from "../../src/modules/extraction/utils/normalizeText.js";

test("NFC normalization after BOM removal", () => {
  const result = normalizeText("e\uFEFF\u0301");

  assert.equal(result, "\u00E9");
  assert.equal(result.length, 1);
});

test("Unicode normalization is idempotent", () => {
  const inputs = [
    "e\uFEFF\u0301",
    "Cafe\u0301",
    "  Nexus AI\r\n",
    "\u0627\u0631\u062F\u0648",
    "\u{1F680}",
    "First\n\n\nSecond",
    "Name    Value",
  ];

  for (const input of inputs) {
    const normalized = normalizeText(input);

    assert.equal(
      normalizeText(normalized),
      normalized
    );

    assert.equal(
      normalized.normalize("NFC"),
      normalized
    );
  }
});

test("Internal table spacing remains preserved", () => {
  assert.equal(
    normalizeText("Name    Value\r\nNexus   AI"),
    "Name    Value\nNexus   AI"
  );
});

test("Blank page normalization remains supported", () => {
  assert.equal(normalizeText(" \r\n "), "");
});

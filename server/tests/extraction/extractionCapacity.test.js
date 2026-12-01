import test from "node:test";
import assert from "node:assert/strict";

import {
  reserveExtractionSlot,
  getReservedExtractionCount,
} from "../../src/utils/extractionCapacity.js";

test("Two extraction reservations are supported", () => {
  const first = reserveExtractionSlot();
  const second = reserveExtractionSlot();

  try {
    assert.equal(getReservedExtractionCount(), 2);
  } finally {
    first();
    second();
  }

  assert.equal(getReservedExtractionCount(), 0);
});

test("Third extraction reservation is rejected", () => {
  const first = reserveExtractionSlot();
  const second = reserveExtractionSlot();

  try {
    assert.throws(
      () => reserveExtractionSlot(),
      error =>
        error.code === "EXTRACTION_BUSY" &&
        error.statusCode === 503
    );

    assert.equal(getReservedExtractionCount(), 2);
  } finally {
    first();
    second();
  }
});

test("Released extraction slot becomes available", () => {
  const first = reserveExtractionSlot();
  const second = reserveExtractionSlot();

  first();

  let third;

  try {
    third = reserveExtractionSlot();

    assert.equal(getReservedExtractionCount(), 2);
  } finally {
    second();
    third?.();
  }

  assert.equal(getReservedExtractionCount(), 0);
});

test("Repeated release does not corrupt capacity", () => {
  const release = reserveExtractionSlot();

  release();
  release();
  release();

  assert.equal(getReservedExtractionCount(), 0);
});

test("Failed operation releases its reservation", async () => {
  const operation = async () => {
    const release = reserveExtractionSlot();

    try {
      throw new Error("Simulated operation failure");
    } finally {
      release();
    }
  };

  await assert.rejects(
    operation,
    /Simulated operation failure/
  );

  assert.equal(getReservedExtractionCount(), 0);
});

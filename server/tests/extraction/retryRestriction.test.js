import test from "node:test";
import assert from "node:assert/strict";

import Document from "../../src/modules/documents/document.model.js";

import {
  beginProcessing,
} from "../../src/modules/extraction/processingState.service.js";

import {
  processDocument,
} from "../../src/modules/extraction/documentProcessing.service.js";

import {
  getReservedExtractionCount,
} from "../../src/utils/extractionCapacity.js";

const userId = "507f1f77bcf86cd799439011";
const documentId = "507f1f77bcf86cd799439012";

const verifyFilter = async (
  t,
  options,
  expectedStatuses,
  service = beginProcessing
) => {
  let capturedFilter;

  t.mock.method(
    Document,
    "findOneAndUpdate",
    filter => {
      capturedFilter = filter;

      return {
        select: async () => null,
      };
    }
  );

  t.mock.method(
    Document,
    "exists",
    async () => ({ _id: documentId })
  );

  await assert.rejects(
    () => service(userId, documentId, options),
    error =>
      error.code === "PROCESSING_CONFLICT" &&
      error.statusCode === 409
  );

  assert.equal(capturedFilter.userId, userId);
  assert.equal(capturedFilter._id, documentId);

  assert.deepEqual(
    capturedFilter.status.$in,
    expectedStatuses
  );
};

test("Normal extraction allows uploaded and failed", async t => {
  await verifyFilter(
    t,
    {},
    ["uploaded", "failed"]
  );
});

test("Forced extraction also allows ready", async t => {
  await verifyFilter(
    t,
    { force: true },
    ["uploaded", "failed", "ready"]
  );
});

test("Retry allows only failed documents", async t => {
  await verifyFilter(
    t,
    { retryOnly: true },
    ["failed"]
  );
});

test("Force and retry cannot be combined", async () => {
  await assert.rejects(
    () => beginProcessing(
      userId,
      documentId,
      {
        force: true,
        retryOnly: true,
      }
    ),
    error =>
      error.code === "INVALID_PROCESSING_OPTIONS" &&
      error.statusCode === 400
  );
});

test("Processing service forwards retry-only option", async t => {
  await verifyFilter(
    t,
    { retryOnly: true },
    ["failed"],
    processDocument
  );

  assert.equal(getReservedExtractionCount(), 0);
});

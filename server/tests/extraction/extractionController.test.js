import test from "node:test";
import assert from "node:assert/strict";

import {
  extract,
  retry,
  getText,
  getPage,
} from "../../src/modules/extraction/extraction.controller.js";

const id = "507f1f77bcf86cd799439011";

const createResponse = () => ({
  statusCode: 200,
  body: null,

  status(code) {
    this.statusCode = code;
    return this;
  },

  json(body) {
    this.body = body;
    return this;
  },
});

const verifyInvalid = async (controller, request) => {
  const res = createResponse();

  await controller({
    user: { id },
    params: { id },
    query: {},
    ...request,
  }, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.code, "VALIDATION_ERROR");
  assert.ok(Array.isArray(res.body.errors));
};

test("Extract rejects invalid document ID", async () => {
  await verifyInvalid(extract, {
    params: { id: "invalid" },
  });
});

test("Extract rejects invalid force option", async () => {
  await verifyInvalid(extract, {
    body: { force: "true" },
  });
});

test("Extract rejects injected user ID", async () => {
  await verifyInvalid(extract, {
    body: { userId: id },
  });
});

test("Retry rejects invalid document ID", async () => {
  await verifyInvalid(retry, {
    params: { id: "invalid" },
  });
});

test("Retry rejects force option", async () => {
  await verifyInvalid(retry, {
    body: { force: true },
  });
});

test("Text controller rejects negative offset", async () => {
  await verifyInvalid(getText, {
    query: { offset: "-1" },
  });
});

test("Text controller rejects excessive limit", async () => {
  await verifyInvalid(getText, {
    query: { limit: "20001" },
  });
});

test("Text controller rejects repeated limits", async () => {
  await verifyInvalid(getText, {
    query: { limit: ["10", "20"] },
  });
});

test("Page controller rejects invalid page number", async () => {
  await verifyInvalid(getPage, {
    params: { id, pageNumber: "0" },
  });
});

test("Page controller validates pagination", async () => {
  await verifyInvalid(getPage, {
    params: { id, pageNumber: "1" },
    query: { limit: "0" },
  });
});

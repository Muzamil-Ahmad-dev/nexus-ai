import test from "node:test";
import assert from "node:assert/strict";

import express from "express";

import {
  once,
} from "node:events";

import {
  randomUUID,
} from "node:crypto";

import {
  extractionRateLimiter,
} from "../../src/middlewares/extractionRateLimit.middleware.js";

import {
  EXTRACTION_CONFIG,
} from "../../src/config/extraction.config.js";

test("Extraction rate limiting integration", async t => {
  const app = express();

  const userOne = randomUUID();
  const userTwo = randomUUID();

  // Mock authentication for isolated tests only.
  app.use((req, res, next) => {
    req.user = {
      id: req.get("x-test-user"),
    };

    next();
  });

  const handler = (req, res) => {
    res.json({ success: true });
  };

  app.post(
    "/extract",
    extractionRateLimiter,
    handler
  );

  app.post(
    "/retry",
    extractionRateLimiter,
    handler
  );

  app.get("/text", handler);

  const server = app.listen(0, "127.0.0.1");

  try {
    await once(server, "listening");

    const baseUrl =
      `http://127.0.0.1:${server.address().port}`;

    const request = (
      endpoint,
      userId,
      method = "POST"
    ) => fetch(`${baseUrl}${endpoint}`, {
      method,

      headers: {
        "x-test-user": userId,
      },
    });

    await t.test(
      "Configured extraction requests are accepted",
      async () => {
        for (
          let i = 0;
          i < EXTRACTION_CONFIG.MAX_EXTRACTIONS_PER_USER;
          i++
        ) {
          const endpoint =
            i % 2 === 0 ? "/extract" : "/retry";

          const response = await request(
            endpoint,
            userOne
          );

          assert.equal(response.status, 200);
          await response.json();
        }
      }
    );

    await t.test(
      "Additional extraction request returns 429",
      async () => {
        const response = await request(
          "/extract",
          userOne
        );

        assert.equal(response.status, 429);

        const body = await response.json();

        assert.equal(body.success, false);

        assert.equal(
          body.code,
          "EXTRACTION_RATE_LIMIT_EXCEEDED"
        );
      }
    );

    await t.test(
      "Retry shares the extraction rate limit",
      async () => {
        const response = await request(
          "/retry",
          userOne
        );

        assert.equal(response.status, 429);
        await response.json();
      }
    );

    await t.test(
      "Rate limit headers are available",
      async () => {
        const response = await request(
          "/extract",
          userOne
        );

        assert.equal(response.status, 429);

        assert.ok(
          response.headers.get("ratelimit")
        );

        assert.ok(
          response.headers.get("ratelimit-policy")
        );

        assert.ok(
          Number(response.headers.get("retry-after")) > 0
        );

        await response.json();
      }
    );

    await t.test(
      "Another user has independent quota",
      async () => {
        const response = await request(
          "/extract",
          userTwo
        );

        assert.equal(response.status, 200);
        await response.json();
      }
    );

    await t.test(
      "Text retrieval does not consume extraction quota",
      async () => {
        const response = await request(
          "/text",
          userOne,
          "GET"
        );

        assert.equal(response.status, 200);
        await response.json();
      }
    );

  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }
});

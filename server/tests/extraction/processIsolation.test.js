import test from "node:test";
import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { createTestPdf } from "./createTestPdf.js";

import {
  runExtractionWorker,
  getActiveExtractionCount,
} from "../../src/modules/extraction/utils/runExtractionWorker.js";

test("Child process failure is contained", async () => {
  const directory = await mkdtemp(
    path.join(tmpdir(), "nexus-crash-test-")
  );

  const fixture = path.join(
    directory,
    "crash-test.cjs"
  );

  const originalFork = childProcess.fork;

  const parentPid = process.pid;

  try {
    await writeFile(
      fixture,
      'process.once("message", () => process.exit(77));'
    );

    childProcess.fork = (
      modulePath,
      args,
      options
    ) => originalFork(
      fixture,
      args,
      options
    );

    syncBuiltinESMExports();

    await assert.rejects(
      () => runExtractionWorker(
        createTestPdf(["Crash test"]),
        ".pdf"
      ),
      error => error.code === "PROCESS_CRASHED"
    );

    assert.equal(process.pid, parentPid);

    assert.equal(getActiveExtractionCount(), 0);

  } finally {
    childProcess.fork = originalFork;

    syncBuiltinESMExports();

    await rm(directory, {
      recursive: true,
      force: true,
    });
  }

  const recovered = await runExtractionWorker(
    createTestPdf(["Recovery successful"]),
    ".pdf"
  );

  assert.equal(
    recovered.text,
    "Recovery successful"
  );

  assert.equal(getActiveExtractionCount(), 0);
});

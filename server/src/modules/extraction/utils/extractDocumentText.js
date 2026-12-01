import {
  readDocumentFile,
} from "./readDocumentFile.js";

import {
  runExtractionWorker,
} from "./runExtractionWorker.js";

import {
  normalizeExtractionResult,
} from "./normalizeExtractionResult.js";

export const extractDocumentText = async (
  document,
  options = {}
) => {
  const startedAt = performance.now();

  const buffer = await readDocumentFile(
    document
  );

  const extracted = await runExtractionWorker(
    buffer,
    document.extension,
    options
  );

  const normalized = normalizeExtractionResult(
    extracted,
    document.extension
  );

  return {
    ...normalized,
    extractionDurationMs: Math.round(
      performance.now() - startedAt
    ),
  };
};

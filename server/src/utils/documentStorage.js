import { mkdir, access } from "node:fs/promises";
import { constants } from "node:fs";

import {
  DOCUMENT_CONFIG,
} from "../config/document.config.js";

export const initializeDocumentStorage = async () => {
  const directory = DOCUMENT_CONFIG.STORAGE_DIRECTORY;

  await mkdir(directory, {
    recursive: true,
  });

  await access(
    directory,
    constants.R_OK | constants.W_OK
  );

  console.log(
    "Document storage initialized successfully"
  );

  return directory;
};

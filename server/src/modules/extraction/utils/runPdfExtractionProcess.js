import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  ExtractionError,
} from "./extractionError.js";

const processPath = fileURLToPath(
  new URL(
    "../processes/pdfExtraction.process.js",
    import.meta.url
  )
);

export const runPdfExtractionProcess = (
  buffer,
  timeoutMs
) => {
  return new Promise((resolve, reject) => {
    let response;
    let failure;
    let timer;

    const child = fork(
      processPath,
      [],
      {
        serialization: "advanced",

        execArgv: [
          "--max-old-space-size=256",
        ],

        stdio: [
          "ignore",
          "ignore",
          "ignore",
          "ipc",
        ],

        windowsHide: true,

        env: Object.fromEntries(
          Object.entries(process.env).filter(
            ([key]) => [
              "PATH",
              "SYSTEMROOT",
              "WINDIR",
              "TEMP",
              "TMP",
            ].includes(key.toUpperCase())
          )
        ),
      }
    );

    const stopProcess = (error) => {
      failure ??= error;

      if (
        child.exitCode === null &&
        child.signalCode === null
      ) {
        child.kill("SIGKILL");
      }
    };

    timer = setTimeout(() => {
      stopProcess(
        new ExtractionError(
          "Document extraction timed out",
          "EXTRACTION_TIMEOUT",
          504
        )
      );
    }, timeoutMs);

    child.once("message", message => {
      response = message;
    });

    child.on("error", () => {
      stopProcess(
        new ExtractionError(
          "PDF extraction process failed",
          "PROCESS_FAILED",
          500
        )
      );
    });

    child.once("close", (code, signal) => {
      clearTimeout(timer);

      if (failure) {
        reject(failure);
        return;
      }

      if (code !== 0 || signal) {
        reject(
          new ExtractionError(
            "PDF extraction process crashed",
            "PROCESS_CRASHED",
            500
          )
        );
        return;
      }

      if (
        response?.success === true &&
        response.result
      ) {
        resolve(response.result);
        return;
      }

      if (
        response?.success === false &&
        response.error
      ) {
        reject(
          new ExtractionError(
            response.error.message,
            response.error.code,
            response.error.statusCode
          )
        );
        return;
      }

      reject(
        new ExtractionError(
          "Invalid PDF process response",
          "INVALID_PROCESS_RESPONSE",
          500
        )
      );
    });

    try {
      child.send(
        { bytes: buffer },
        error => {
          if (error) {
            stopProcess(
              new ExtractionError(
                "PDF process communication failed",
                "PROCESS_IPC_FAILED",
                500
              )
            );
          }
        }
      );

    } catch {
      stopProcess(
        new ExtractionError(
          "Unable to send document to PDF process",
          "PROCESS_IPC_FAILED",
          500
        )
      );
    }
  });
};

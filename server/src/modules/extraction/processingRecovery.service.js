import Document from "../documents/document.model.js";
import DocumentText from "./documentText.model.js";

import {
  EXTRACTION_CONFIG,
} from "../../config/extraction.config.js";

const { STATUS } = EXTRACTION_CONFIG;

export const recoverInterruptedProcessing = async () => {
  const documents = await Document.find({
    status: STATUS.PROCESSING,
  })
    .select("_id userId +processingToken")
    .lean();

  const summary = {
    detected: documents.length,
    recovered: 0,
    skipped: 0,
    removedTextRecords: 0,
  };

  for (const document of documents) {
    const filter = {
      _id: document._id,
      userId: document.userId,
      status: STATUS.PROCESSING,
      processingToken:
        document.processingToken ?? null,
    };

    const exists = await Document.exists(filter);

    if (!exists) {
      summary.skipped++;
      continue;
    }

    const removed = await DocumentText.deleteMany({
      documentId: document._id,
      userId: document.userId,
    });

    summary.removedTextRecords +=
      removed.deletedCount;

    const updated = await Document.updateOne(
      filter,
      {
        $set: {
          status: STATUS.FAILED,
          processingToken: null,
          processingStartedAt: null,
          processedAt: null,
          pageCount: 0,
          characterCount: 0,
          chunkCount: 0,
          errorMessage:
            "Document processing was interrupted. Please retry.",
        },
      },
      {
        runValidators: true,
      }
    );

    if (updated.modifiedCount === 1) {
      summary.recovered++;
    } else {
      summary.skipped++;
    }
  }

  return summary;
};

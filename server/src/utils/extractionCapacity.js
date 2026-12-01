import {
  EXTRACTION_CONFIG,
} from "../config/extraction.config.js";

import {
  ExtractionError,
} from "../modules/extraction/utils/extractionError.js";

let activeReservations = 0;

export const getReservedExtractionCount = () =>
  activeReservations;

export const reserveExtractionSlot = () => {
  if (
    activeReservations >=
    EXTRACTION_CONFIG.MAX_CONCURRENT_EXTRACTIONS
  ) {
    throw new ExtractionError(
      "Extraction service is busy. Please retry",
      "EXTRACTION_BUSY",
      503
    );
  }

  activeReservations++;

  let released = false;

  return () => {
    if (released) {
      return;
    }

    released = true;

    activeReservations--;
  };
};

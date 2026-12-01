import {
  EXTRACTION_CONFIG,
} from "../../../config/extraction.config.js";

import {
  ExtractionError,
} from "./extractionError.js";

const isHighSurrogate = code =>
  code >= 0xD800 && code <= 0xDBFF;

const isLowSurrogate = code =>
  code >= 0xDC00 && code <= 0xDFFF;

const splitsSurrogatePair = (text, position) =>
  position > 0 &&
  position < text.length &&
  isHighSurrogate(text.charCodeAt(position - 1)) &&
  isLowSurrogate(text.charCodeAt(position));

export const paginateText = (
  text,
  offset = 0,
  limit = EXTRACTION_CONFIG.PREVIEW_CHARACTER_LIMIT
) => {
  if (typeof text !== "string") {
    throw new ExtractionError(
      "Invalid extracted text",
      "INVALID_TEXT",
      422
    );
  }

  if (
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > text.length ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > EXTRACTION_CONFIG.MAX_TEXT_PAGE_SIZE
  ) {
    throw new ExtractionError(
      "Invalid pagination parameters",
      "INVALID_PAGINATION",
      400
    );
  }

  if (splitsSurrogatePair(text, offset)) {
    throw new ExtractionError(
      "Offset splits a Unicode character",
      "INVALID_TEXT_OFFSET",
      400
    );
  }

  let end = Math.min(
    offset + limit,
    text.length
  );

  if (splitsSurrogatePair(text, end)) {
    end--;

    if (end === offset) {
      end += 2;
    }
  }

  const content = text.slice(offset, end);
  const hasMore = end < text.length;

  return {
    text: content,

    pagination: {
      offset,
      limit,
      returnedCharacters: content.length,
      totalCharacters: text.length,
      nextOffset: hasMore ? end : null,
      hasMore,
    },
  };
};

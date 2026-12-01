export class ExtractionError extends Error {
  constructor(
    message,
    code = "EXTRACTION_FAILED",
    statusCode = 422
  ) {
    super(message);

    this.name = "ExtractionError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

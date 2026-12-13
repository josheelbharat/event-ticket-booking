/**
 * An expected, client-facing error (validation, auth, business rule).
 * The error handler turns it into a JSON response with the given status code.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

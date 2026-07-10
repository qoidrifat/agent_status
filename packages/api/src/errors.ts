/**
 * @claude-status/api/errors
 * Typed error classes for consistent API error responses.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public errorCode?: string,
    /** Optional response headers (e.g. Retry-After for rate limiting) */
    public headers?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  toJSON() {
    return {
      error: this.errorCode ?? this.message,
      message: this.message,
    };
  }
}

/** 400 Bad Request — invalid input, missing required fields */
export class ValidationError extends ApiError {
  constructor(message: string) {
    super(message, 400, 'Validation error');
    this.name = 'ValidationError';
  }
}

/** 404 Not Found — resource does not exist */
export class NotFoundError extends ApiError {
  constructor(resource: string) {
    super(`${resource} not found`, 404, `${resource} not found`);
    this.name = 'NotFoundError';
  }
}

/** 409 Conflict — resource already exists, duplicate, or state conflict */
export class ConflictError extends ApiError {
  constructor(message: string) {
    super(message, 409, 'Conflict');
    this.name = 'ConflictError';
  }
}

/** 429 Too Many Requests — rate limit exceeded */
export class RateLimitError extends ApiError {
  constructor(retryAfterMs?: number) {
    const msg = retryAfterMs
      ? `Rate limit exceeded. Retry after ${Math.ceil(retryAfterMs / 1000)}s`
      : 'Rate limit exceeded';
    super(msg, 429, 'Rate limit exceeded', retryAfterMs
      ? { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) }
      : undefined,
    );
    this.name = 'RateLimitError';
  }
}

/** 501 Not Implemented — feature not yet available */
export class NotImplementedError extends ApiError {
  constructor(feature?: string) {
    const msg = feature
      ? `"${feature}" is not implemented yet`
      : 'Not implemented';
    super(msg, 501, 'Not implemented');
    this.name = 'NotImplementedError';
  }
}

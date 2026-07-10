import { describe, it, expect } from 'vitest';
import {
  ApiError,
  ValidationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  NotImplementedError,
} from './errors';

// ---------------------------------------------------------------------------
// ApiError — base class
// ---------------------------------------------------------------------------
describe('ApiError', () => {
  it('should create an error with the given message and status code', () => {
    const err = new ApiError('Something went wrong', 500);
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toBe('Something went wrong');
    expect(err.statusCode).toBe(500);
    expect(err.name).toBe('ApiError');
  });

  it('should default errorCode to undefined', () => {
    const err = new ApiError('test', 400);
    expect(err.errorCode).toBeUndefined();
  });

  it('should default headers to undefined', () => {
    const err = new ApiError('test', 400);
    expect(err.headers).toBeUndefined();
  });

  it('should accept an optional errorCode', () => {
    const err = new ApiError('Not found', 404, 'NOT_FOUND');
    expect(err.errorCode).toBe('NOT_FOUND');
  });

  it('should accept optional headers', () => {
    const err = new ApiError('test', 429, 'LIMIT', {
      'Retry-After': '120',
    });
    expect(err.headers).toEqual({ 'Retry-After': '120' });
  });

  describe('toJSON()', () => {
    it('should return error and message fields', () => {
      const err = new ApiError('Something went wrong', 500);
      const json = err.toJSON();
      expect(json).toHaveProperty('error');
      expect(json).toHaveProperty('message');
    });

    it('should use errorCode as error field when provided', () => {
      const err = new ApiError('Not found', 404, 'Resource not found');
      expect(err.toJSON()).toEqual({
        error: 'Resource not found',
        message: 'Not found',
      });
    });

    it('should fall back to message as error field when errorCode is absent', () => {
      const err = new ApiError('Something went wrong', 500);
      expect(err.toJSON()).toEqual({
        error: 'Something went wrong',
        message: 'Something went wrong',
      });
    });

    it('should contain only error and message keys (no extras)', () => {
      const err = new ApiError('test', 400);
      expect(Object.keys(err.toJSON())).toEqual(['error', 'message']);
    });
  });

  describe('instanceof chain', () => {
    it('should be an instance of Error', () => {
      expect(new ApiError('test', 500)).toBeInstanceOf(Error);
    });

    it('should be an instance of ApiError', () => {
      expect(new ApiError('test', 500)).toBeInstanceOf(ApiError);
    });
  });
});

// ---------------------------------------------------------------------------
// ValidationError — 400 Bad Request
// ---------------------------------------------------------------------------
describe('ValidationError', () => {
  it('should extend ApiError', () => {
    const err = new ValidationError('name is required');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toBeInstanceOf(ValidationError);
  });

  it('should have status 400', () => {
    const err = new ValidationError('invalid input');
    expect(err.statusCode).toBe(400);
  });

  it('should have name ValidationError', () => {
    const err = new ValidationError('test');
    expect(err.name).toBe('ValidationError');
  });

  it('should have errorCode "Validation error"', () => {
    const err = new ValidationError('name is required');
    expect(err.errorCode).toBe('Validation error');
  });

  it('should preserve the message', () => {
    const err = new ValidationError('name and type are required');
    expect(err.message).toBe('name and type are required');
  });

  it('should have no headers', () => {
    const err = new ValidationError('test');
    expect(err.headers).toBeUndefined();
  });

  describe('toJSON()', () => {
    it('should return Validation error as error field', () => {
      const err = new ValidationError('name is required');
      expect(err.toJSON()).toEqual({
        error: 'Validation error',
        message: 'name is required',
      });
    });
  });
});

// ---------------------------------------------------------------------------
// NotFoundError — 404
// ---------------------------------------------------------------------------
describe('NotFoundError', () => {
  it('should extend ApiError', () => {
    const err = new NotFoundError('Provider');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toBeInstanceOf(NotFoundError);
  });

  it('should have status 404', () => {
    const err = new NotFoundError('Model');
    expect(err.statusCode).toBe(404);
  });

  it('should have name NotFoundError', () => {
    const err = new NotFoundError('test');
    expect(err.name).toBe('NotFoundError');
  });

  it('should include the resource name in the message', () => {
    const err = new NotFoundError('Provider');
    expect(err.message).toBe('Provider not found');
  });

  it('should include the resource name in the errorCode', () => {
    const err = new NotFoundError('Model');
    expect(err.errorCode).toBe('Model not found');
  });

  it('should handle resource names with spaces', () => {
    const err = new NotFoundError('API Provider');
    expect(err.message).toBe('API Provider not found');
  });

  describe('toJSON()', () => {
    it('should return resource not found as both error and message fields', () => {
      const err = new NotFoundError('Plugin');
      expect(err.toJSON()).toEqual({
        error: 'Plugin not found',
        message: 'Plugin not found',
      });
    });
  });
});

// ---------------------------------------------------------------------------
// ConflictError — 409
// ---------------------------------------------------------------------------
describe('ConflictError', () => {
  it('should extend ApiError', () => {
    const err = new ConflictError('Model already exists');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toBeInstanceOf(ConflictError);
  });

  it('should have status 409', () => {
    const err = new ConflictError('duplicate');
    expect(err.statusCode).toBe(409);
  });

  it('should have name ConflictError', () => {
    const err = new ConflictError('test');
    expect(err.name).toBe('ConflictError');
  });

  it('should have errorCode "Conflict"', () => {
    const err = new ConflictError('Model already exists');
    expect(err.errorCode).toBe('Conflict');
  });

  it('should preserve the message', () => {
    const err = new ConflictError('Duplicate provider name');
    expect(err.message).toBe('Duplicate provider name');
  });

  describe('toJSON()', () => {
    it('should return Conflict as error field', () => {
      const err = new ConflictError('Already exists');
      expect(err.toJSON()).toEqual({
        error: 'Conflict',
        message: 'Already exists',
      });
    });
  });
});

// ---------------------------------------------------------------------------
// RateLimitError — 429
// ---------------------------------------------------------------------------
describe('RateLimitError', () => {
  it('should extend ApiError', () => {
    const err = new RateLimitError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toBeInstanceOf(RateLimitError);
  });

  it('should have status 429', () => {
    const err = new RateLimitError();
    expect(err.statusCode).toBe(429);
  });

  it('should have name RateLimitError', () => {
    const err = new RateLimitError();
    expect(err.name).toBe('RateLimitError');
  });

  it('should have errorCode "Rate limit exceeded"', () => {
    const err = new RateLimitError();
    expect(err.errorCode).toBe('Rate limit exceeded');
  });

  it('should have a default message without retryAfterMs', () => {
    const err = new RateLimitError();
    expect(err.message).toBe('Rate limit exceeded');
  });

  it('should include retry time in the message when retryAfterMs is provided', () => {
    const err = new RateLimitError(5000);
    expect(err.message).toBe('Rate limit exceeded. Retry after 5s');
  });

  it('should round up retry seconds', () => {
    const err = new RateLimitError(1000);
    expect(err.message).toContain('1s');
  });

  describe('headers', () => {
    it('should not have Retry-After header when retryAfterMs is not provided', () => {
      const err = new RateLimitError();
      expect(err.headers).toBeUndefined();
    });

    it('should set Retry-After header when retryAfterMs is provided', () => {
      const err = new RateLimitError(30000);
      expect(err.headers).toBeDefined();
      expect(err.headers!['Retry-After']).toBe('30');
    });

    it('should set Retry-After to 1 for values under 1000ms', () => {
      const err = new RateLimitError(500);
      expect(err.headers!['Retry-After']).toBe('1');
    });

    it('should have exactly one header key', () => {
      const err = new RateLimitError(10000);
      expect(Object.keys(err.headers!)).toEqual(['Retry-After']);
    });
  });

  describe('toJSON()', () => {
    it('should return rate limit error info', () => {
      const err = new RateLimitError();
      expect(err.toJSON()).toEqual({
        error: 'Rate limit exceeded',
        message: 'Rate limit exceeded',
      });
    });

    it('should include retry message when retryAfterMs provided', () => {
      const err = new RateLimitError(60000);
      expect(err.toJSON()).toEqual({
        error: 'Rate limit exceeded',
        message: 'Rate limit exceeded. Retry after 60s',
      });
    });
  });
});

// ---------------------------------------------------------------------------
// NotImplementedError — 501
// ---------------------------------------------------------------------------
describe('NotImplementedError', () => {
  it('should extend ApiError', () => {
    const err = new NotImplementedError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toBeInstanceOf(NotImplementedError);
  });

  it('should have status 501', () => {
    const err = new NotImplementedError();
    expect(err.statusCode).toBe(501);
  });

  it('should have name NotImplementedError', () => {
    const err = new NotImplementedError();
    expect(err.name).toBe('NotImplementedError');
  });

  it('should have errorCode "Not implemented"', () => {
    const err = new NotImplementedError();
    expect(err.errorCode).toBe('Not implemented');
  });

  it('should have a default message without feature name', () => {
    const err = new NotImplementedError();
    expect(err.message).toBe('Not implemented');
  });

  it('should include the feature name in the message when provided', () => {
    const err = new NotImplementedError('batch-delete');
    expect(err.message).toBe('"batch-delete" is not implemented yet');
  });

  describe('toJSON()', () => {
    it('should return not implemented info', () => {
      const err = new NotImplementedError();
      expect(err.toJSON()).toEqual({
        error: 'Not implemented',
        message: 'Not implemented',
      });
    });

    it('should include feature name when provided', () => {
      const err = new NotImplementedError('rate-limiting');
      expect(err.toJSON()).toEqual({
        error: 'Not implemented',
        message: '"rate-limiting" is not implemented yet',
      });
    });
  });
});

// ---------------------------------------------------------------------------
// Cross-class inheritance
// ---------------------------------------------------------------------------
describe('Error class inheritance chain', () => {
  it('should correctly identify all subclasses via instanceof', () => {
    const validation = new ValidationError('test');
    const notFound = new NotFoundError('Resource');
    const conflict = new ConflictError('test');
    const rateLimit = new RateLimitError();
    const notImplemented = new NotImplementedError();

    // All are ApiErrors
    expect(validation).toBeInstanceOf(ApiError);
    expect(notFound).toBeInstanceOf(ApiError);
    expect(conflict).toBeInstanceOf(ApiError);
    expect(rateLimit).toBeInstanceOf(ApiError);
    expect(notImplemented).toBeInstanceOf(ApiError);

    // Specific types are NOT other types
    expect(validation).not.toBeInstanceOf(NotFoundError);
    expect(notFound).not.toBeInstanceOf(ValidationError);
    expect(conflict).not.toBeInstanceOf(RateLimitError);
    expect(rateLimit).not.toBeInstanceOf(NotImplementedError);
    expect(notImplemented).not.toBeInstanceOf(ConflictError);
  });

  it('should produce unique status codes per error type', () => {
    const codes = [
      new ValidationError('a').statusCode,
      new NotFoundError('b').statusCode,
      new ConflictError('c').statusCode,
      new RateLimitError().statusCode,
      new NotImplementedError().statusCode,
    ];
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('should all produce JSON with error and message keys', () => {
    const errors = [
      new ValidationError('a'),
      new NotFoundError('b'),
      new ConflictError('c'),
      new RateLimitError(),
      new NotImplementedError(),
    ];
    for (const err of errors) {
      const json = err.toJSON();
      expect(json).toHaveProperty('error');
      expect(json).toHaveProperty('message');
      expect(Object.keys(json)).toEqual(['error', 'message']);
    }
  });
});

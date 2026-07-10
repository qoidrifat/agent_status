/**
 * Storage-layer errors. Kept framework-agnostic (no dependency on the API
 * package) so the HTTP boundary can map `code` to an appropriate status.
 */
export type StorageErrorCode = 'NOT_FOUND' | 'CONFLICT';

export class StorageError extends Error {
  readonly code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
  }
}

export class DomainError extends Error {
  code: 'FORBIDDEN' | 'NOT_FOUND' | 'INVALID_STATE' | 'CONFLICT';
  constructor(code: 'FORBIDDEN' | 'NOT_FOUND' | 'INVALID_STATE' | 'CONFLICT', message: string) {
    super(message);
    this.code = code;
    this.name = 'DomainError';
  }
}

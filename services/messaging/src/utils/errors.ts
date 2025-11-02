export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class MessageError extends AppError {
  constructor(message: string, code: string = 'MESSAGE_ERROR') {
    super(message, 400, code);
  }
}

export class EncryptionError extends AppError {
  constructor(message: string = 'Encryption failed') {
    super(message, 500, 'ENCRYPTION_ERROR');
  }
}

export class ModerationError extends AppError {
  constructor(message: string = 'Content moderation failed') {
    super(message, 400, 'MODERATION_ERROR');
  }
}

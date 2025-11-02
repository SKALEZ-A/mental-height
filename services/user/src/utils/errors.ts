export class UserError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message);
    this.name = 'UserError';
  }
}

export class UserNotFoundError extends UserError {
  constructor(message: string = 'User not found') {
    super(message, 404, 'USER_NOT_FOUND');
    this.name = 'UserNotFoundError';
  }
}

export class DuplicateUserError extends UserError {
  constructor(message: string = 'User already exists') {
    super(message, 409, 'DUPLICATE_USER');
    this.name = 'DuplicateUserError';
  }
}

export class UnauthorizedUserError extends UserError {
  constructor(message: string = 'Unauthorized access') {
    super(message, 403, 'UNAUTHORIZED_USER');
    this.name = 'UnauthorizedUserError';
  }
}

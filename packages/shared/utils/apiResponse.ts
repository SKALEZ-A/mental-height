export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: ApiError;
  metadata?: ResponseMetadata;
}

export interface ApiError {
  code: string;
  message: string;
  details?: any;
  stack?: string;
}

export interface ResponseMetadata {
  timestamp: string;
  requestId?: string;
  pagination?: PaginationMetadata;
  rateLimit?: RateLimitMetadata;
}

export interface PaginationMetadata {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface RateLimitMetadata {
  limit: number;
  remaining: number;
  reset: number;
}

export class ResponseBuilder {
  static success<T>(data: T, message?: string, metadata?: ResponseMetadata): ApiResponse<T> {
    return {
      success: true,
      message,
      data,
      metadata: {
        timestamp: new Date().toISOString(),
        ...metadata,
      },
    };
  }

  static error(error: ApiError, metadata?: ResponseMetadata): ApiResponse {
    return {
      success: false,
      error,
      metadata: {
        timestamp: new Date().toISOString(),
        ...metadata,
      },
    };
  }

  static paginated<T>(
    data: T[],
    page: number,
    limit: number,
    total: number,
    message?: string
  ): ApiResponse<T[]> {
    const totalPages = Math.ceil(total / limit);
    
    return {
      success: true,
      message,
      data,
      metadata: {
        timestamp: new Date().toISOString(),
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      },
    };
  }

  static created<T>(data: T, message: string = 'Resource created successfully'): ApiResponse<T> {
    return this.success(data, message);
  }

  static updated<T>(data: T, message: string = 'Resource updated successfully'): ApiResponse<T> {
    return this.success(data, message);
  }

  static deleted(message: string = 'Resource deleted successfully'): ApiResponse {
    return this.success(null, message);
  }

  static notFound(message: string = 'Resource not found'): ApiResponse {
    return this.error({
      code: 'NOT_FOUND',
      message,
    });
  }

  static badRequest(message: string = 'Bad request', details?: any): ApiResponse {
    return this.error({
      code: 'BAD_REQUEST',
      message,
      details,
    });
  }

  static unauthorized(message: string = 'Unauthorized'): ApiResponse {
    return this.error({
      code: 'UNAUTHORIZED',
      message,
    });
  }

  static forbidden(message: string = 'Forbidden'): ApiResponse {
    return this.error({
      code: 'FORBIDDEN',
      message,
    });
  }

  static conflict(message: string = 'Resource conflict'): ApiResponse {
    return this.error({
      code: 'CONFLICT',
      message,
    });
  }

  static validationError(details: any): ApiResponse {
    return this.error({
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details,
    });
  }

  static internalError(message: string = 'Internal server error', stack?: string): ApiResponse {
    return this.error({
      code: 'INTERNAL_ERROR',
      message,
      stack: process.env.NODE_ENV === 'development' ? stack : undefined,
    });
  }

  static serviceUnavailable(message: string = 'Service unavailable'): ApiResponse {
    return this.error({
      code: 'SERVICE_UNAVAILABLE',
      message,
    });
  }

  static tooManyRequests(message: string = 'Too many requests', rateLimit?: RateLimitMetadata): ApiResponse {
    return this.error(
      {
        code: 'TOO_MANY_REQUESTS',
        message,
      },
      {
        timestamp: new Date().toISOString(),
        rateLimit,
      }
    );
  }
}

export const successResponse = ResponseBuilder.success;
export const errorResponse = ResponseBuilder.error;
export const paginatedResponse = ResponseBuilder.paginated;
export const createdResponse = ResponseBuilder.created;
export const updatedResponse = ResponseBuilder.updated;
export const deletedResponse = ResponseBuilder.deleted;
export const notFoundResponse = ResponseBuilder.notFound;
export const badRequestResponse = ResponseBuilder.badRequest;
export const unauthorizedResponse = ResponseBuilder.unauthorized;
export const forbiddenResponse = ResponseBuilder.forbidden;
export const conflictResponse = ResponseBuilder.conflict;
export const validationErrorResponse = ResponseBuilder.validationError;
export const internalErrorResponse = ResponseBuilder.internalError;
export const serviceUnavailableResponse = ResponseBuilder.serviceUnavailable;
export const tooManyRequestsResponse = ResponseBuilder.tooManyRequests;

export default ResponseBuilder;

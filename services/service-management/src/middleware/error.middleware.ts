import { Request, Response, NextFunction } from 'express';
import { ServiceError, ValidationError } from '../utils/errors';
import { logger } from '../utils/logger';

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Log error
  logger.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    path: req.path,
    method: req.method,
    body: req.body,
    query: req.query,
    params: req.params,
    user: (req as any).user?.id
  });

  // Handle known errors
  if (error instanceof ServiceError) {
    return res.status(error.statusCode).json({
      error: error.name,
      message: error.message,
      code: error.code,
      ...(error instanceof ValidationError && { fields: error.fields })
    });
  }

  // Handle Prisma errors
  if (error.constructor.name === 'PrismaClientKnownRequestError') {
    return handlePrismaError(error as any, res);
  }

  // Handle JWT errors
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'UnauthorizedError',
      message: 'Invalid authentication token'
    });
  }

  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'UnauthorizedError',
      message: 'Authentication token has expired'
    });
  }

  // Handle multer errors
  if (error.name === 'MulterError') {
    return handleMulterError(error as any, res);
  }

  // Default error response
  return res.status(500).json({
    error: 'InternalServerError',
    message: process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred'
      : error.message
  });
};

function handlePrismaError(error: any, res: Response) {
  switch (error.code) {
    case 'P2002':
      return res.status(409).json({
        error: 'ConflictError',
        message: 'A record with this value already exists',
        field: error.meta?.target
      });

    case 'P2025':
      return res.status(404).json({
        error: 'NotFoundError',
        message: 'Record not found'
      });

    case 'P2003':
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Foreign key constraint failed',
        field: error.meta?.field_name
      });

    case 'P2011':
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Null constraint violation',
        field: error.meta?.constraint
      });

    default:
      return res.status(500).json({
        error: 'DatabaseError',
        message: 'A database error occurred'
      });
  }
}

function handleMulterError(error: any, res: Response) {
  switch (error.code) {
    case 'LIMIT_FILE_SIZE':
      return res.status(400).json({
        error: 'FileUploadError',
        message: 'File size exceeds the maximum allowed size'
      });

    case 'LIMIT_FILE_COUNT':
      return res.status(400).json({
        error: 'FileUploadError',
        message: 'Too many files uploaded'
      });

    case 'LIMIT_UNEXPECTED_FILE':
      return res.status(400).json({
        error: 'FileUploadError',
        message: 'Unexpected file field'
      });

    default:
      return res.status(400).json({
        error: 'FileUploadError',
        message: error.message || 'File upload failed'
      });
  }
}

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    error: 'NotFoundError',
    message: `Route ${req.method} ${req.path} not found`
  });
};

export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

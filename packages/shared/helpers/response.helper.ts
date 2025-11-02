import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: any[];
  meta?: any;
}

export function successResponse<T>(
  res: Response,
  data: T,
  message?: string,
  statusCode: number = 200,
  meta?: any
): Response {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message,
    meta
  };

  return res.status(statusCode).json(response);
}

export function errorResponse(
  res: Response,
  message: string,
  statusCode: number = 500,
  errors?: any[]
): Response {
  const response: ApiResponse = {
    success: false,
    message,
    errors
  };

  return res.status(statusCode).json(response);
}

export function createdResponse<T>(
  res: Response,
  data: T,
  message: string = 'Resource created successfully'
): Response {
  return successResponse(res, data, message, 201);
}

export function noContentResponse(res: Response): Response {
  return res.status(204).send();
}

export function notFoundResponse(
  res: Response,
  message: string = 'Resource not found'
): Response {
  return errorResponse(res, message, 404);
}

export function badRequestResponse(
  res: Response,
  message: string = 'Bad request',
  errors?: any[]
): Response {
  return errorResponse(res, message, 400, errors);
}

export function unauthorizedResponse(
  res: Response,
  message: string = 'Unauthorized'
): Response {
  return errorResponse(res, message, 401);
}

export function forbiddenResponse(
  res: Response,
  message: string = 'Forbidden'
): Response {
  return errorResponse(res, message, 403);
}

export function conflictResponse(
  res: Response,
  message: string = 'Resource conflict'
): Response {
  return errorResponse(res, message, 409);
}

export function validationErrorResponse(
  res: Response,
  errors: any[],
  message: string = 'Validation failed'
): Response {
  return errorResponse(res, message, 422, errors);
}

export function internalServerErrorResponse(
  res: Response,
  message: string = 'Internal server error'
): Response {
  return errorResponse(res, message, 500);
}

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/errors';
import { CacheService } from '../services/cache.service';
import logger from '../utils/logger';

const cacheService = new CacheService();

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    accountType: string;
    role?: string;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No token provided', 401);
    }

    const token = authHeader.substring(7);

    // Check if token is blacklisted
    const isBlacklisted = await cacheService.exists(`blacklist:${token}`);
    if (isBlacklisted) {
      throw new AppError('Token has been revoked', 401);
    }

    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const decoded = jwt.verify(token, secret) as any;

    // Check if user session exists in cache
    const sessionKey = `session:${decoded.userId}:${decoded.sessionId}`;
    const sessionExists = await cacheService.exists(sessionKey);

    if (!sessionExists) {
      throw new AppError('Session expired or invalid', 401);
    }

    req.user = {
      id: decoded.userId,
      email: decoded.email,
      accountType: decoded.accountType,
      role: decoded.role
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid token', 401));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new AppError('Token expired', 401));
    } else {
      next(error);
    }
  }
};

export const authorize = (...allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }

    const userRole = req.user.role || req.user.accountType;

    if (!allowedRoles.includes(userRole)) {
      throw new AppError('Forbidden: Insufficient permissions', 403);
    }

    next();
  };
};

export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const decoded = jwt.verify(token, secret) as any;

    req.user = {
      id: decoded.userId,
      email: decoded.email,
      accountType: decoded.accountType,
      role: decoded.role
    };

    next();
  } catch (error) {
    // If token is invalid, just continue without user
    next();
  }
};

export const requireOwnership = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    throw new AppError('Unauthorized', 401);
  }

  const resourceUserId = req.params.userId || req.params.id;

  if (req.user.id !== resourceUserId && req.user.role !== 'ADMIN') {
    throw new AppError('Forbidden: You can only access your own resources', 403);
  }

  next();
};

export const apiKeyAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const apiKey = req.headers['x-api-key'] as string;

    if (!apiKey) {
      throw new AppError('API key required', 401);
    }

    // Validate API key against database or cache
    const validKey = await cacheService.get(`apikey:${apiKey}`);

    if (!validKey) {
      throw new AppError('Invalid API key', 401);
    }

    next();
  } catch (error) {
    next(error);
  }
};

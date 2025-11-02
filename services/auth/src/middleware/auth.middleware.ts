import { Request, Response, NextFunction } from 'express';
import { TokenService } from '../services/token.service';
import { AuthService } from '../services/auth.service';
import { ApiError } from '../utils/errors';

const tokenService = new TokenService();
const authService = new AuthService();

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        accountType: string;
        status: string;
        emailVerified: boolean;
      };
    }
  }
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'No token provided');
    }

    const token = authHeader.substring(7);

    const payload = await tokenService.verifyAccessToken(token);

    const user = await authService.validateUser(payload.userId);

    req.user = user;

    next();
  } catch (error) {
    next(error);
  }
};

export const requireEmailVerification = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return next(new ApiError(401, 'Unauthorized'));
  }

  if (!req.user.emailVerified) {
    return next(new ApiError(403, 'Email verification required'));
  }

  next();
};

export const requireAccountType = (...allowedTypes: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, 'Unauthorized'));
    }

    if (!allowedTypes.includes(req.user.accountType)) {
      return next(new ApiError(403, 'Insufficient permissions'));
    }

    next();
  };
};

export const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const payload = await tokenService.verifyAccessToken(token);
      const user = await authService.validateUser(payload.userId);
      req.user = user;
    }

    next();
  } catch (error) {
    next();
  }
};

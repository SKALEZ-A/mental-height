import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export interface RequestLogData {
  method: string;
  url: string;
  status: number;
  duration: number;
  ip: string;
  userAgent?: string;
  userId?: string;
  requestId?: string;
}

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const requestId = req.headers['x-request-id'] as string || generateRequestId();

  req.headers['x-request-id'] = requestId;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData: RequestLogData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration,
      ip: req.ip || req.socket.remoteAddress || 'unknown',
      userAgent: req.get('user-agent'),
      userId: (req as any).user?.userId,
      requestId,
    };

    if (res.statusCode >= 500) {
      logger.error('Request failed', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('Request error', logData);
    } else {
      logger.info('Request completed', logData);
    }
  });

  next();
};

const generateRequestId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
};

export default requestLogger;

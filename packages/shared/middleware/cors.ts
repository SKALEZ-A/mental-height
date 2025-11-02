import { Request, Response, NextFunction } from 'express';

export interface CorsOptions {
  origin?: string | string[] | ((origin: string) => boolean);
  methods?: string[];
  allowedHeaders?: string[];
  exposedHeaders?: string[];
  credentials?: boolean;
  maxAge?: number;
  preflightContinue?: boolean;
  optionsSuccessStatus?: number;
}

const defaultOptions: CorsOptions = {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: [],
  credentials: true,
  maxAge: 86400,
  preflightContinue: false,
  optionsSuccessStatus: 204
};

export function cors(options: CorsOptions = {}) {
  const opts = { ...defaultOptions, ...options };

  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin || '';

    // Handle origin
    if (typeof opts.origin === 'string') {
      res.setHeader('Access-Control-Allow-Origin', opts.origin);
    } else if (Array.isArray(opts.origin)) {
      if (opts.origin.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
      }
    } else if (typeof opts.origin === 'function') {
      if (opts.origin(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
      }
    }

    // Handle credentials
    if (opts.credentials) {
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }

    // Handle exposed headers
    if (opts.exposedHeaders && opts.exposedHeaders.length > 0) {
      res.setHeader('Access-Control-Expose-Headers', opts.exposedHeaders.join(', '));
    }

    // Handle preflight
    if (req.method === 'OPTIONS') {
      if (opts.methods) {
        res.setHeader('Access-Control-Allow-Methods', opts.methods.join(', '));
      }
      if (opts.allowedHeaders) {
        res.setHeader('Access-Control-Allow-Headers', opts.allowedHeaders.join(', '));
      }
      if (opts.maxAge) {
        res.setHeader('Access-Control-Max-Age', opts.maxAge.toString());
      }

      if (!opts.preflightContinue) {
        res.status(opts.optionsSuccessStatus || 204).end();
        return;
      }
    }

    next();
  };
}

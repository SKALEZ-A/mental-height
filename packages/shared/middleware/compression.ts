import { Request, Response, NextFunction } from 'express';
import * as zlib from 'zlib';

export interface CompressionOptions {
  threshold?: number;
  level?: number;
  filter?: (req: Request, res: Response) => boolean;
}

const defaultOptions: CompressionOptions = {
  threshold: 1024,
  level: 6,
  filter: (req, res) => {
    const contentType = res.getHeader('Content-Type') as string;
    if (!contentType) return false;
    
    return /json|text|javascript|css|xml/.test(contentType);
  }
};

export function compression(options: CompressionOptions = {}) {
  const opts = { ...defaultOptions, ...options };

  return (req: Request, res: Response, next: NextFunction) => {
    const acceptEncoding = req.headers['accept-encoding'] || '';
    
    if (!opts.filter || !opts.filter(req, res)) {
      return next();
    }

    const originalWrite = res.write.bind(res);
    const originalEnd = res.end.bind(res);
    let chunks: Buffer[] = [];

    res.write = function(chunk: any, ...args: any[]): boolean {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      return true;
    };

    res.end = function(chunk?: any, ...args: any[]): Response {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }

      const buffer = Buffer.concat(chunks);

      if (buffer.length < (opts.threshold || 1024)) {
        res.write = originalWrite;
        res.end = originalEnd;
        return originalEnd(buffer);
      }

      if (acceptEncoding.includes('gzip')) {
        res.setHeader('Content-Encoding', 'gzip');
        const compressed = zlib.gzipSync(buffer, { level: opts.level });
        res.write = originalWrite;
        res.end = originalEnd;
        return originalEnd(compressed);
      } else if (acceptEncoding.includes('deflate')) {
        res.setHeader('Content-Encoding', 'deflate');
        const compressed = zlib.deflateSync(buffer, { level: opts.level });
        res.write = originalWrite;
        res.end = originalEnd;
        return originalEnd(compressed);
      }

      res.write = originalWrite;
      res.end = originalEnd;
      return originalEnd(buffer);
    };

    next();
  };
}

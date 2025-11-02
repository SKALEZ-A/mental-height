import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';
import { config } from '../config';

interface Span {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  operationName: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  tags: Record<string, any>;
  logs: Array<{ timestamp: number; fields: Record<string, any> }>;
  status: 'success' | 'error';
  error?: Error;
}

interface Trace {
  traceId: string;
  spans: Span[];
  startTime: number;
  endTime?: number;
  duration?: number;
  serviceName: string;
}

class TracingManager {
  private traces: Map<string, Trace> = new Map();
  private activeSpans: Map<string, Span> = new Map();
  private readonly maxTraces: number = 1000;
  private readonly samplingRate: number;
  private readonly serviceName: string;

  constructor(serviceName: string, samplingRate: number = 0.1) {
    this.serviceName = serviceName;
    this.samplingRate = samplingRate;
  }

  public shouldSample(): boolean {
    return Math.random() < this.samplingRate;
  }

  public startTrace(traceId?: string): string {
    const id = traceId || uuidv4();
    
    if (!this.traces.has(id)) {
      this.traces.set(id, {
        traceId: id,
        spans: [],
        startTime: Date.now(),
        serviceName: this.serviceName,
      });

      // Prevent memory overflow
      if (this.traces.size > this.maxTraces) {
        const oldestKey = this.traces.keys().next().value;
        this.traces.delete(oldestKey);
      }
    }

    return id;
  }

  public startSpan(
    traceId: string,
    operationName: string,
    parentSpanId?: string,
    tags?: Record<string, any>
  ): string {
    const spanId = uuidv4();
    
    const span: Span = {
      traceId,
      spanId,
      parentSpanId,
      operationName,
      startTime: Date.now(),
      tags: tags || {},
      logs: [],
      status: 'success',
    };

    this.activeSpans.set(spanId, span);

    const trace = this.traces.get(traceId);
    if (trace) {
      trace.spans.push(span);
    }

    return spanId;
  }

  public endSpan(spanId: string, error?: Error): void {
    const span = this.activeSpans.get(spanId);
    if (!span) return;

    span.endTime = Date.now();
    span.duration = span.endTime - span.startTime;

    if (error) {
      span.status = 'error';
      span.error = error;
      span.tags.error = true;
      span.tags.errorMessage = error.message;
      span.tags.errorStack = error.stack;
    }

    this.activeSpans.delete(spanId);

    // Update trace end time
    const trace = this.traces.get(span.traceId);
    if (trace) {
      trace.endTime = Date.now();
      trace.duration = trace.endTime - trace.startTime;
    }
  }

  public addSpanTag(spanId: string, key: string, value: any): void {
    const span = this.activeSpans.get(spanId);
    if (span) {
      span.tags[key] = value;
    }
  }

  public addSpanLog(spanId: string, fields: Record<string, any>): void {
    const span = this.activeSpans.get(spanId);
    if (span) {
      span.logs.push({
        timestamp: Date.now(),
        fields,
      });
    }
  }

  public getTrace(traceId: string): Trace | undefined {
    return this.traces.get(traceId);
  }

  public getAllTraces(): Trace[] {
    return Array.from(this.traces.values());
  }

  public getTracesByTimeRange(startTime: number, endTime: number): Trace[] {
    return Array.from(this.traces.values()).filter(
      trace => trace.startTime >= startTime && (trace.endTime || Date.now()) <= endTime
    );
  }

  public getTracesByDuration(minDuration: number, maxDuration?: number): Trace[] {
    return Array.from(this.traces.values()).filter(trace => {
      if (!trace.duration) return false;
      if (maxDuration) {
        return trace.duration >= minDuration && trace.duration <= maxDuration;
      }
      return trace.duration >= minDuration;
    });
  }

  public getErrorTraces(): Trace[] {
    return Array.from(this.traces.values()).filter(trace =>
      trace.spans.some(span => span.status === 'error')
    );
  }

  public exportTrace(traceId: string): string {
    const trace = this.traces.get(traceId);
    if (!trace) return '';

    // Export in Jaeger format
    return JSON.stringify({
      traceID: trace.traceId,
      spans: trace.spans.map(span => ({
        traceID: span.traceId,
        spanID: span.spanId,
        parentSpanID: span.parentSpanId,
        operationName: span.operationName,
        startTime: span.startTime * 1000, // microseconds
        duration: (span.duration || 0) * 1000, // microseconds
        tags: Object.entries(span.tags).map(([key, value]) => ({
          key,
          type: typeof value,
          value: String(value),
        })),
        logs: span.logs.map(log => ({
          timestamp: log.timestamp * 1000,
          fields: Object.entries(log.fields).map(([key, value]) => ({
            key,
            type: typeof value,
            value: String(value),
          })),
        })),
      })),
      processes: {
        [this.serviceName]: {
          serviceName: this.serviceName,
          tags: [],
        },
      },
    }, null, 2);
  }

  public clear(): void {
    this.traces.clear();
    this.activeSpans.clear();
  }

  public getStats(): {
    totalTraces: number;
    activeSpans: number;
    errorTraces: number;
    avgDuration: number;
  } {
    const traces = Array.from(this.traces.values());
    const errorTraces = this.getErrorTraces().length;
    const durations = traces.filter(t => t.duration).map(t => t.duration!);
    const avgDuration = durations.length > 0
      ? durations.reduce((a, b) => a + b, 0) / durations.length
      : 0;

    return {
      totalTraces: traces.length,
      activeSpans: this.activeSpans.size,
      errorTraces,
      avgDuration,
    };
  }
}

const tracingManager = new TracingManager(
  config.tracing.serviceName,
  config.tracing.samplingRate
);

declare global {
  namespace Express {
    interface Request {
      traceId?: string;
      spanId?: string;
    }
  }
}

export const tracingMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  if (!config.tracing.enabled) {
    next();
    return;
  }

  // Check if we should sample this request
  if (!tracingManager.shouldSample()) {
    next();
    return;
  }

  // Extract or create trace ID
  const traceId = req.get('X-Trace-ID') || tracingManager.startTrace();
  const parentSpanId = req.get('X-Parent-Span-ID');

  // Start span for this request
  const spanId = tracingManager.startSpan(
    traceId,
    `${req.method} ${req.path}`,
    parentSpanId,
    {
      'http.method': req.method,
      'http.url': req.url,
      'http.path': req.path,
      'http.host': req.hostname,
      'http.user_agent': req.get('User-Agent'),
      'http.remote_addr': req.ip,
      'component': 'api-gateway',
    }
  );

  // Attach to request
  req.traceId = traceId;
  req.spanId = spanId;

  // Add trace headers to response
  res.set('X-Trace-ID', traceId);
  res.set('X-Span-ID', spanId);

  // Track response
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;

    tracingManager.addSpanTag(spanId, 'http.status_code', res.statusCode);
    tracingManager.addSpanTag(spanId, 'http.response_size', res.get('Content-Length') || 0);
    tracingManager.addSpanTag(spanId, 'duration_ms', duration);

    if (res.statusCode >= 400) {
      tracingManager.addSpanTag(spanId, 'error', true);
      tracingManager.addSpanLog(spanId, {
        event: 'error',
        'http.status_code': res.statusCode,
        message: `HTTP ${res.statusCode}`,
      });
    }

    tracingManager.endSpan(spanId);
  });

  res.on('error', (error: Error) => {
    tracingManager.addSpanLog(spanId, {
      event: 'error',
      'error.kind': error.name,
      message: error.message,
      stack: error.stack,
    });
    tracingManager.endSpan(spanId, error);
  });

  next();
};

export const createChildSpan = (
  req: Request,
  operationName: string,
  tags?: Record<string, any>
): string | null => {
  if (!req.traceId) return null;
  return tracingManager.startSpan(req.traceId, operationName, req.spanId, tags);
};

export const endChildSpan = (spanId: string, error?: Error): void => {
  tracingManager.endSpan(spanId, error);
};

export const addSpanTag = (spanId: string, key: string, value: any): void => {
  tracingManager.addSpanTag(spanId, key, value);
};

export const addSpanLog = (spanId: string, fields: Record<string, any>): void => {
  tracingManager.addSpanLog(spanId, fields);
};

export const getTrace = (traceId: string): Trace | undefined => {
  return tracingManager.getTrace(traceId);
};

export const getAllTraces = (): Trace[] => {
  return tracingManager.getAllTraces();
};

export const getErrorTraces = (): Trace[] => {
  return tracingManager.getErrorTraces();
};

export const exportTrace = (traceId: string): string => {
  return tracingManager.exportTrace(traceId);
};

export const getTracingStats = () => {
  return tracingManager.getStats();
};

export { TracingManager, tracingManager, Span, Trace };

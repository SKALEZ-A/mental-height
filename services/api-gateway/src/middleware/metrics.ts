import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

interface MetricData {
  timestamp: number;
  method: string;
  path: string;
  statusCode: number;
  responseTime: number;
  contentLength: number;
  userAgent?: string;
  ip?: string;
  userId?: string;
}

interface AggregatedMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  requestsByMethod: Record<string, number>;
  requestsByStatus: Record<number, number>;
  requestsByPath: Record<string, number>;
  errorRate: number;
  throughput: number;
}

class MetricsCollector {
  private metrics: MetricData[] = [];
  private readonly maxMetrics: number = 10000;
  private readonly aggregationInterval: number = 60000; // 1 minute
  private aggregationTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.startAggregation();
  }

  public record(metric: MetricData): void {
    this.metrics.push(metric);

    // Prevent memory overflow
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }
  }

  public getMetrics(since?: number): MetricData[] {
    if (since) {
      return this.metrics.filter(m => m.timestamp >= since);
    }
    return [...this.metrics];
  }

  public getAggregatedMetrics(timeWindow: number = 3600000): AggregatedMetrics {
    const now = Date.now();
    const windowStart = now - timeWindow;
    const windowMetrics = this.metrics.filter(m => m.timestamp >= windowStart);

    if (windowMetrics.length === 0) {
      return this.getEmptyMetrics();
    }

    const totalRequests = windowMetrics.length;
    const successfulRequests = windowMetrics.filter(m => m.statusCode >= 200 && m.statusCode < 400).length;
    const failedRequests = totalRequests - successfulRequests;

    const responseTimes = windowMetrics.map(m => m.responseTime);
    const averageResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
    const minResponseTime = Math.min(...responseTimes);
    const maxResponseTime = Math.max(...responseTimes);

    const requestsByMethod: Record<string, number> = {};
    const requestsByStatus: Record<number, number> = {};
    const requestsByPath: Record<string, number> = {};

    windowMetrics.forEach(metric => {
      requestsByMethod[metric.method] = (requestsByMethod[metric.method] || 0) + 1;
      requestsByStatus[metric.statusCode] = (requestsByStatus[metric.statusCode] || 0) + 1;
      requestsByPath[metric.path] = (requestsByPath[metric.path] || 0) + 1;
    });

    const errorRate = (failedRequests / totalRequests) * 100;
    const throughput = (totalRequests / (timeWindow / 1000)); // requests per second

    return {
      totalRequests,
      successfulRequests,
      failedRequests,
      averageResponseTime,
      minResponseTime,
      maxResponseTime,
      requestsByMethod,
      requestsByStatus,
      requestsByPath,
      errorRate,
      throughput,
    };
  }

  private getEmptyMetrics(): AggregatedMetrics {
    return {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      minResponseTime: 0,
      maxResponseTime: 0,
      requestsByMethod: {},
      requestsByStatus: {},
      requestsByPath: {},
      errorRate: 0,
      throughput: 0,
    };
  }

  public getTopPaths(limit: number = 10, timeWindow: number = 3600000): Array<{ path: string; count: number }> {
    const metrics = this.getAggregatedMetrics(timeWindow);
    return Object.entries(metrics.requestsByPath)
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  public getSlowestPaths(limit: number = 10, timeWindow: number = 3600000): Array<{ path: string; avgTime: number }> {
    const now = Date.now();
    const windowStart = now - timeWindow;
    const windowMetrics = this.metrics.filter(m => m.timestamp >= windowStart);

    const pathTimes: Record<string, number[]> = {};

    windowMetrics.forEach(metric => {
      if (!pathTimes[metric.path]) {
        pathTimes[metric.path] = [];
      }
      pathTimes[metric.path].push(metric.responseTime);
    });

    return Object.entries(pathTimes)
      .map(([path, times]) => ({
        path,
        avgTime: times.reduce((a, b) => a + b, 0) / times.length,
      }))
      .sort((a, b) => b.avgTime - a.avgTime)
      .slice(0, limit);
  }

  public getErrorPaths(limit: number = 10, timeWindow: number = 3600000): Array<{ path: string; errors: number }> {
    const now = Date.now();
    const windowStart = now - timeWindow;
    const windowMetrics = this.metrics.filter(
      m => m.timestamp >= windowStart && m.statusCode >= 400
    );

    const pathErrors: Record<string, number> = {};

    windowMetrics.forEach(metric => {
      pathErrors[metric.path] = (pathErrors[metric.path] || 0) + 1;
    });

    return Object.entries(pathErrors)
      .map(([path, errors]) => ({ path, errors }))
      .sort((a, b) => b.errors - a.errors)
      .slice(0, limit);
  }

  public getUserMetrics(userId: string, timeWindow: number = 3600000): AggregatedMetrics {
    const now = Date.now();
    const windowStart = now - timeWindow;
    const userMetrics = this.metrics.filter(
      m => m.timestamp >= windowStart && m.userId === userId
    );

    if (userMetrics.length === 0) {
      return this.getEmptyMetrics();
    }

    // Reuse aggregation logic
    const temp = this.metrics;
    this.metrics = userMetrics;
    const result = this.getAggregatedMetrics(timeWindow);
    this.metrics = temp;

    return result;
  }

  private startAggregation(): void {
    this.aggregationTimer = setInterval(() => {
      const metrics = this.getAggregatedMetrics(this.aggregationInterval);
      logger.info('Metrics aggregation:', {
        totalRequests: metrics.totalRequests,
        errorRate: metrics.errorRate.toFixed(2) + '%',
        avgResponseTime: metrics.averageResponseTime.toFixed(2) + 'ms',
        throughput: metrics.throughput.toFixed(2) + ' req/s',
      });
    }, this.aggregationInterval);
  }

  public stopAggregation(): void {
    if (this.aggregationTimer) {
      clearInterval(this.aggregationTimer);
      this.aggregationTimer = null;
    }
  }

  public clear(): void {
    this.metrics = [];
  }

  public exportMetrics(): string {
    const metrics = this.getAggregatedMetrics();
    
    // Prometheus format
    let output = '';
    output += `# HELP http_requests_total Total number of HTTP requests\n`;
    output += `# TYPE http_requests_total counter\n`;
    output += `http_requests_total ${metrics.totalRequests}\n\n`;

    output += `# HELP http_requests_success Successful HTTP requests\n`;
    output += `# TYPE http_requests_success counter\n`;
    output += `http_requests_success ${metrics.successfulRequests}\n\n`;

    output += `# HELP http_requests_failed Failed HTTP requests\n`;
    output += `# TYPE http_requests_failed counter\n`;
    output += `http_requests_failed ${metrics.failedRequests}\n\n`;

    output += `# HELP http_request_duration_milliseconds HTTP request latency\n`;
    output += `# TYPE http_request_duration_milliseconds summary\n`;
    output += `http_request_duration_milliseconds{quantile="0.5"} ${metrics.averageResponseTime}\n`;
    output += `http_request_duration_milliseconds{quantile="0.9"} ${metrics.maxResponseTime}\n`;
    output += `http_request_duration_milliseconds_sum ${metrics.averageResponseTime * metrics.totalRequests}\n`;
    output += `http_request_duration_milliseconds_count ${metrics.totalRequests}\n\n`;

    output += `# HELP http_error_rate HTTP error rate percentage\n`;
    output += `# TYPE http_error_rate gauge\n`;
    output += `http_error_rate ${metrics.errorRate}\n\n`;

    output += `# HELP http_throughput HTTP throughput (requests per second)\n`;
    output += `# TYPE http_throughput gauge\n`;
    output += `http_throughput ${metrics.throughput}\n\n`;

    return output;
  }
}

const metricsCollector = new MetricsCollector();

export const metricsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();

  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const contentLength = parseInt(res.get('Content-Length') || '0', 10);

    metricsCollector.record({
      timestamp: Date.now(),
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      responseTime,
      contentLength,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
      userId: req.user?.id,
    });
  });

  next();
};

export const getMetrics = (since?: number): MetricData[] => {
  return metricsCollector.getMetrics(since);
};

export const getAggregatedMetrics = (timeWindow?: number): AggregatedMetrics => {
  return metricsCollector.getAggregatedMetrics(timeWindow);
};

export const getTopPaths = (limit?: number, timeWindow?: number) => {
  return metricsCollector.getTopPaths(limit, timeWindow);
};

export const getSlowestPaths = (limit?: number, timeWindow?: number) => {
  return metricsCollector.getSlowestPaths(limit, timeWindow);
};

export const getErrorPaths = (limit?: number, timeWindow?: number) => {
  return metricsCollector.getErrorPaths(limit, timeWindow);
};

export const getUserMetrics = (userId: string, timeWindow?: number) => {
  return metricsCollector.getUserMetrics(userId, timeWindow);
};

export const exportMetrics = (): string => {
  return metricsCollector.exportMetrics();
};

export const clearMetrics = (): void => {
  metricsCollector.clear();
};

export { MetricsCollector, metricsCollector };

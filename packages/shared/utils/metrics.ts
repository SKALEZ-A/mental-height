export interface Metric {
  name: string;
  value: number;
  timestamp: Date;
  tags?: Record<string, string>;
}

export class MetricsCollector {
  private metrics: Map<string, Metric[]> = new Map();
  private maxMetricsPerName: number = 1000;

  recordMetric(name: string, value: number, tags?: Record<string, string>): void {
    const metric: Metric = {
      name,
      value,
      timestamp: new Date(),
      tags,
    };

    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    const metricsList = this.metrics.get(name)!;
    metricsList.push(metric);

    if (metricsList.length > this.maxMetricsPerName) {
      metricsList.shift();
    }
  }

  getMetrics(name: string, limit?: number): Metric[] {
    const metrics = this.metrics.get(name) || [];
    return limit ? metrics.slice(-limit) : metrics;
  }

  getAverageValue(name: string, timeWindowMs?: number): number {
    const metrics = this.getMetrics(name);
    
    let filteredMetrics = metrics;
    if (timeWindowMs) {
      const cutoffTime = Date.now() - timeWindowMs;
      filteredMetrics = metrics.filter(m => m.timestamp.getTime() >= cutoffTime);
    }

    if (filteredMetrics.length === 0) return 0;

    const sum = filteredMetrics.reduce((acc, m) => acc + m.value, 0);
    return sum / filteredMetrics.length;
  }

  getMaxValue(name: string, timeWindowMs?: number): number {
    const metrics = this.getMetrics(name);
    
    let filteredMetrics = metrics;
    if (timeWindowMs) {
      const cutoffTime = Date.now() - timeWindowMs;
      filteredMetrics = metrics.filter(m => m.timestamp.getTime() >= cutoffTime);
    }

    if (filteredMetrics.length === 0) return 0;

    return Math.max(...filteredMetrics.map(m => m.value));
  }

  getMinValue(name: string, timeWindowMs?: number): number {
    const metrics = this.getMetrics(name);
    
    let filteredMetrics = metrics;
    if (timeWindowMs) {
      const cutoffTime = Date.now() - timeWindowMs;
      filteredMetrics = metrics.filter(m => m.timestamp.getTime() >= cutoffTime);
    }

    if (filteredMetrics.length === 0) return 0;

    return Math.min(...filteredMetrics.map(m => m.value));
  }

  clearMetrics(name?: string): void {
    if (name) {
      this.metrics.delete(name);
    } else {
      this.metrics.clear();
    }
  }

  getAllMetricNames(): string[] {
    return Array.from(this.metrics.keys());
  }

  getMetricsSummary(): Record<string, { count: number; avg: number; min: number; max: number }> {
    const summary: Record<string, any> = {};

    for (const name of this.getAllMetricNames()) {
      const metrics = this.getMetrics(name);
      const values = metrics.map(m => m.value);

      summary[name] = {
        count: values.length,
        avg: values.reduce((a, b) => a + b, 0) / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
      };
    }

    return summary;
  }
}

export const metricsCollector = new MetricsCollector();

export interface HealthCheck {
  service: string;
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: Date;
  responseTime?: number;
  details?: Record<string, any>;
}

export class MonitoringService {
  private healthChecks: Map<string, HealthCheck> = new Map();
  private uptimeStart: Date = new Date();

  recordHealthCheck(check: HealthCheck): void {
    this.healthChecks.set(check.service, check);
  }

  getHealthCheck(service: string): HealthCheck | undefined {
    return this.healthChecks.get(service);
  }

  getAllHealthChecks(): HealthCheck[] {
    return Array.from(this.healthChecks.values());
  }

  getSystemHealth(): {
    status: 'healthy' | 'unhealthy' | 'degraded';
    services: HealthCheck[];
    uptime: number;
  } {
    const services = this.getAllHealthChecks();
    const unhealthyCount = services.filter(s => s.status === 'unhealthy').length;
    const degradedCount = services.filter(s => s.status === 'degraded').length;

    let status: 'healthy' | 'unhealthy' | 'degraded' = 'healthy';
    if (unhealthyCount > 0) status = 'unhealthy';
    else if (degradedCount > 0) status = 'degraded';

    return {
      status,
      services,
      uptime: Date.now() - this.uptimeStart.getTime(),
    };
  }

  async checkServiceHealth(serviceName: string, checkFn: () => Promise<boolean>): Promise<HealthCheck> {
    const startTime = Date.now();
    
    try {
      const isHealthy = await checkFn();
      const responseTime = Date.now() - startTime;

      const check: HealthCheck = {
        service: serviceName,
        status: isHealthy ? 'healthy' : 'unhealthy',
        timestamp: new Date(),
        responseTime,
      };

      this.recordHealthCheck(check);
      return check;
    } catch (error) {
      const check: HealthCheck = {
        service: serviceName,
        status: 'unhealthy',
        timestamp: new Date(),
        details: { error: (error as Error).message },
      };

      this.recordHealthCheck(check);
      return check;
    }
  }

  getUptime(): number {
    return Date.now() - this.uptimeStart.getTime();
  }

  resetUptime(): void {
    this.uptimeStart = new Date();
  }
}

export const monitoringService = new MonitoringService();

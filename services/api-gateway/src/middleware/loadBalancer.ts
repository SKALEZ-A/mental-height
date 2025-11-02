import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

interface ServiceInstance {
  url: string;
  weight: number;
  healthy: boolean;
  activeConnections: number;
  totalRequests: number;
  failureCount: number;
  lastHealthCheck: number;
  responseTime: number;
}

enum LoadBalancingStrategy {
  ROUND_ROBIN = 'ROUND_ROBIN',
  LEAST_CONNECTIONS = 'LEAST_CONNECTIONS',
  WEIGHTED_ROUND_ROBIN = 'WEIGHTED_ROUND_ROBIN',
  IP_HASH = 'IP_HASH',
  RANDOM = 'RANDOM',
}

class LoadBalancer {
  private instances: Map<string, ServiceInstance[]> = new Map();
  private currentIndex: Map<string, number> = new Map();
  private strategy: LoadBalancingStrategy = LoadBalancingStrategy.ROUND_ROBIN;
  private healthCheckInterval: NodeJS.Timeout | null = null;

  constructor(strategy: LoadBalancingStrategy = LoadBalancingStrategy.ROUND_ROBIN) {
    this.strategy = strategy;
    this.startHealthChecks();
  }

  public registerService(serviceName: string, instances: string[], weights?: number[]): void {
    const serviceInstances: ServiceInstance[] = instances.map((url, index) => ({
      url,
      weight: weights?.[index] || 1,
      healthy: true,
      activeConnections: 0,
      totalRequests: 0,
      failureCount: 0,
      lastHealthCheck: Date.now(),
      responseTime: 0,
    }));

    this.instances.set(serviceName, serviceInstances);
    this.currentIndex.set(serviceName, 0);
    logger.info(`Registered service ${serviceName} with ${instances.length} instances`);
  }

  public getNextInstance(serviceName: string, clientIp?: string): ServiceInstance | null {
    const instances = this.instances.get(serviceName);
    if (!instances || instances.length === 0) {
      return null;
    }

    const healthyInstances = instances.filter(i => i.healthy);
    if (healthyInstances.length === 0) {
      logger.warn(`No healthy instances available for ${serviceName}`);
      return null;
    }

    switch (this.strategy) {
      case LoadBalancingStrategy.ROUND_ROBIN:
        return this.roundRobin(serviceName, healthyInstances);

      case LoadBalancingStrategy.LEAST_CONNECTIONS:
        return this.leastConnections(healthyInstances);

      case LoadBalancingStrategy.WEIGHTED_ROUND_ROBIN:
        return this.weightedRoundRobin(serviceName, healthyInstances);

      case LoadBalancingStrategy.IP_HASH:
        return this.ipHash(healthyInstances, clientIp || '');

      case LoadBalancingStrategy.RANDOM:
        return this.random(healthyInstances);

      default:
        return this.roundRobin(serviceName, healthyInstances);
    }
  }

  private roundRobin(serviceName: string, instances: ServiceInstance[]): ServiceInstance {
    const currentIdx = this.currentIndex.get(serviceName) || 0;
    const instance = instances[currentIdx % instances.length];
    this.currentIndex.set(serviceName, (currentIdx + 1) % instances.length);
    return instance;
  }

  private leastConnections(instances: ServiceInstance[]): ServiceInstance {
    return instances.reduce((min, instance) =>
      instance.activeConnections < min.activeConnections ? instance : min
    );
  }

  private weightedRoundRobin(serviceName: string, instances: ServiceInstance[]): ServiceInstance {
    const totalWeight = instances.reduce((sum, i) => sum + i.weight, 0);
    const currentIdx = this.currentIndex.get(serviceName) || 0;
    
    let weightSum = 0;
    for (const instance of instances) {
      weightSum += instance.weight;
      if (currentIdx < weightSum) {
        this.currentIndex.set(serviceName, currentIdx + 1);
        return instance;
      }
    }

    this.currentIndex.set(serviceName, 0);
    return instances[0];
  }

  private ipHash(instances: ServiceInstance[], clientIp: string): ServiceInstance {
    const hash = this.hashCode(clientIp);
    const index = Math.abs(hash) % instances.length;
    return instances[index];
  }

  private random(instances: ServiceInstance[]): ServiceInstance {
    const index = Math.floor(Math.random() * instances.length);
    return instances[index];
  }

  private hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash;
  }

  public recordRequest(serviceName: string, instanceUrl: string, success: boolean, responseTime: number): void {
    const instances = this.instances.get(serviceName);
    if (!instances) return;

    const instance = instances.find(i => i.url === instanceUrl);
    if (!instance) return;

    instance.totalRequests++;
    instance.responseTime = (instance.responseTime + responseTime) / 2;

    if (success) {
      instance.failureCount = Math.max(0, instance.failureCount - 1);
    } else {
      instance.failureCount++;
      if (instance.failureCount >= 3) {
        instance.healthy = false;
        logger.warn(`Marking instance ${instanceUrl} as unhealthy`);
      }
    }
  }

  public incrementConnections(serviceName: string, instanceUrl: string): void {
    const instances = this.instances.get(serviceName);
    if (!instances) return;

    const instance = instances.find(i => i.url === instanceUrl);
    if (instance) {
      instance.activeConnections++;
    }
  }

  public decrementConnections(serviceName: string, instanceUrl: string): void {
    const instances = this.instances.get(serviceName);
    if (!instances) return;

    const instance = instances.find(i => i.url === instanceUrl);
    if (instance) {
      instance.activeConnections = Math.max(0, instance.activeConnections - 1);
    }
  }

  private async healthCheck(instance: ServiceInstance): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${instance.url}/health`, {
        signal: controller.signal,
      });

      clearTimeout(timeout);
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  private startHealthChecks(): void {
    this.healthCheckInterval = setInterval(async () => {
      for (const [serviceName, instances] of this.instances.entries()) {
        for (const instance of instances) {
          const isHealthy = await this.healthCheck(instance);
          const wasHealthy = instance.healthy;
          instance.healthy = isHealthy;
          instance.lastHealthCheck = Date.now();

          if (wasHealthy !== isHealthy) {
            logger.info(`Instance ${instance.url} health changed: ${isHealthy ? 'healthy' : 'unhealthy'}`);
          }

          if (isHealthy && instance.failureCount > 0) {
            instance.failureCount = Math.max(0, instance.failureCount - 1);
          }
        }
      }
    }, 30000); // Check every 30 seconds
  }

  public stopHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }

  public getStats(serviceName: string): ServiceInstance[] | null {
    return this.instances.get(serviceName) || null;
  }

  public getAllStats(): Record<string, ServiceInstance[]> {
    const stats: Record<string, ServiceInstance[]> = {};
    this.instances.forEach((value, key) => {
      stats[key] = value.map(i => ({ ...i }));
    });
    return stats;
  }
}

const loadBalancerInstance = new LoadBalancer();

// Initialize with service instances (in production, this would come from service discovery)
const initializeServices = () => {
  // Example: Register services with multiple instances
  // loadBalancerInstance.registerService('auth', ['http://auth-1:3001', 'http://auth-2:3001']);
};

export const loadBalancer = (serviceUrl: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const serviceName = serviceUrl.split('://')[1]?.split(':')[0] || serviceUrl;
    const instance = loadBalancerInstance.getNextInstance(serviceName, req.ip);

    if (!instance) {
      res.status(503).json({
        error: 'Service Unavailable',
        message: 'No healthy service instances available',
      });
      return;
    }

    // Track connection
    loadBalancerInstance.incrementConnections(serviceName, instance.url);

    const startTime = Date.now();

    // Override target URL
    (req as any).loadBalancedTarget = instance.url;

    // Track response
    res.on('finish', () => {
      const responseTime = Date.now() - startTime;
      const success = res.statusCode < 500;
      loadBalancerInstance.recordRequest(serviceName, instance.url, success, responseTime);
      loadBalancerInstance.decrementConnections(serviceName, instance.url);
    });

    next();
  };
};

export const getLoadBalancerStats = () => {
  return loadBalancerInstance.getAllStats();
};

export { LoadBalancer, loadBalancerInstance };

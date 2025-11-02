import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

interface CircuitBreakerStats {
  failures: number;
  successes: number;
  lastFailureTime: number | null;
  state: CircuitState;
  nextAttempt: number;
}

class CircuitBreaker {
  private circuits: Map<string, CircuitBreakerStats> = new Map();
  private readonly failureThreshold: number;
  private readonly successThreshold: number;
  private readonly timeout: number;
  private readonly resetTimeout: number;

  constructor() {
    this.failureThreshold = config.circuitBreaker.failureThreshold;
    this.successThreshold = config.circuitBreaker.successThreshold;
    this.timeout = config.circuitBreaker.timeout;
    this.resetTimeout = config.circuitBreaker.resetTimeout;
  }

  private getCircuit(service: string): CircuitBreakerStats {
    if (!this.circuits.has(service)) {
      this.circuits.set(service, {
        failures: 0,
        successes: 0,
        lastFailureTime: null,
        state: CircuitState.CLOSED,
        nextAttempt: 0,
      });
    }
    return this.circuits.get(service)!;
  }

  public canRequest(service: string): boolean {
    const circuit = this.getCircuit(service);
    const now = Date.now();

    switch (circuit.state) {
      case CircuitState.CLOSED:
        return true;

      case CircuitState.OPEN:
        if (now >= circuit.nextAttempt) {
          circuit.state = CircuitState.HALF_OPEN;
          circuit.successes = 0;
          logger.info(`Circuit breaker for ${service} entering HALF_OPEN state`);
          return true;
        }
        return false;

      case CircuitState.HALF_OPEN:
        return true;

      default:
        return false;
    }
  }

  public recordSuccess(service: string): void {
    const circuit = this.getCircuit(service);

    if (circuit.state === CircuitState.HALF_OPEN) {
      circuit.successes++;
      if (circuit.successes >= this.successThreshold) {
        circuit.state = CircuitState.CLOSED;
        circuit.failures = 0;
        circuit.successes = 0;
        logger.info(`Circuit breaker for ${service} closed after successful requests`);
      }
    } else if (circuit.state === CircuitState.CLOSED) {
      circuit.failures = Math.max(0, circuit.failures - 1);
    }
  }

  public recordFailure(service: string): void {
    const circuit = this.getCircuit(service);
    const now = Date.now();

    circuit.failures++;
    circuit.lastFailureTime = now;

    if (circuit.state === CircuitState.HALF_OPEN) {
      circuit.state = CircuitState.OPEN;
      circuit.nextAttempt = now + this.resetTimeout;
      logger.warn(`Circuit breaker for ${service} reopened after failure in HALF_OPEN state`);
    } else if (circuit.state === CircuitState.CLOSED && circuit.failures >= this.failureThreshold) {
      circuit.state = CircuitState.OPEN;
      circuit.nextAttempt = now + this.resetTimeout;
      logger.warn(`Circuit breaker for ${service} opened after ${circuit.failures} failures`);
    }
  }

  public getState(service: string): CircuitState {
    return this.getCircuit(service).state;
  }

  public getStats(service: string): CircuitBreakerStats {
    return { ...this.getCircuit(service) };
  }

  public reset(service: string): void {
    this.circuits.delete(service);
    logger.info(`Circuit breaker for ${service} reset`);
  }

  public getAllStats(): Record<string, CircuitBreakerStats> {
    const stats: Record<string, CircuitBreakerStats> = {};
    this.circuits.forEach((value, key) => {
      stats[key] = { ...value };
    });
    return stats;
  }
}

const circuitBreakerInstance = new CircuitBreaker();

export const circuitBreaker = (service: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!circuitBreakerInstance.canRequest(service)) {
      logger.warn(`Circuit breaker OPEN for ${service}, rejecting request`);
      res.status(503).json({
        error: 'Service Unavailable',
        message: 'Service is temporarily unavailable. Please try again later.',
        service,
        state: circuitBreakerInstance.getState(service),
      });
      return;
    }

    // Store original end function
    const originalEnd = res.end;
    const originalSend = res.send;

    // Override end to record success/failure
    res.end = function (chunk?: any, encoding?: any, callback?: any): Response {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        circuitBreakerInstance.recordSuccess(service);
      } else if (res.statusCode >= 500) {
        circuitBreakerInstance.recordFailure(service);
      }
      return originalEnd.call(this, chunk, encoding, callback);
    };

    res.send = function (body?: any): Response {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        circuitBreakerInstance.recordSuccess(service);
      } else if (res.statusCode >= 500) {
        circuitBreakerInstance.recordFailure(service);
      }
      return originalSend.call(this, body);
    };

    // Handle proxy errors
    res.on('error', () => {
      circuitBreakerInstance.recordFailure(service);
    });

    next();
  };
};

export const getCircuitBreakerStats = () => {
  return circuitBreakerInstance.getAllStats();
};

export const resetCircuitBreaker = (service: string) => {
  circuitBreakerInstance.reset(service);
};

/**
 * Throttle and debounce utilities for rate limiting function execution
 */

export interface ThrottleOptions {
  leading?: boolean;
  trailing?: boolean;
}

export function throttle<T extends (...args: any[]) => any>(
  func: T,
  wait: number,
  options: ThrottleOptions = {}
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  let previous = 0;
  let result: any;

  const { leading = true, trailing = true } = options;

  const later = function(context: any, args: any[]) {
    previous = leading === false ? 0 : Date.now();
    timeout = null;
    result = func.apply(context, args);
  };

  return function(this: any, ...args: Parameters<T>) {
    const now = Date.now();

    if (!previous && leading === false) {
      previous = now;
    }

    const remaining = wait - (now - previous);

    if (remaining <= 0 || remaining > wait) {
      if (timeout) {
        clearTimeout(timeout);
        timeout = null;
      }

      previous = now;
      result = func.apply(this, args);
    } else if (!timeout && trailing) {
      timeout = setTimeout(() => later(this, args), remaining);
    }

    return result;
  };
}

export interface DebounceOptions {
  leading?: boolean;
  trailing?: boolean;
  maxWait?: number;
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number,
  options: DebounceOptions = {}
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  let maxTimeout: NodeJS.Timeout | null = null;
  let result: any;

  const { leading = false, trailing = true, maxWait } = options;

  const later = function(context: any, args: any[]) {
    timeout = null;
    if (maxTimeout) {
      clearTimeout(maxTimeout);
      maxTimeout = null;
    }
    if (trailing) {
      result = func.apply(context, args);
    }
  };

  return function(this: any, ...args: Parameters<T>) {
    const callNow = leading && !timeout;

    if (timeout) {
      clearTimeout(timeout);
    }

    timeout = setTimeout(() => later(this, args), wait);

    if (maxWait && !maxTimeout) {
      maxTimeout = setTimeout(() => {
        if (timeout) {
          clearTimeout(timeout);
        }
        result = func.apply(this, args);
        timeout = null;
        maxTimeout = null;
      }, maxWait);
    }

    if (callNow) {
      result = func.apply(this, args);
    }

    return result;
  };
}

export class RateLimiter {
  private tokens: number;
  private maxTokens: number;
  private refillRate: number;
  private lastRefill: number;

  constructor(maxTokens: number, refillRate: number) {
    this.maxTokens = maxTokens;
    this.tokens = maxTokens;
    this.refillRate = refillRate;
    this.lastRefill = Date.now();
  }

  tryAcquire(tokens: number = 1): boolean {
    this.refill();

    if (this.tokens >= tokens) {
      this.tokens -= tokens;
      return true;
    }

    return false;
  }

  async acquire(tokens: number = 1): Promise<void> {
    while (!this.tryAcquire(tokens)) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  private refill(): void {
    const now = Date.now();
    const timePassed = now - this.lastRefill;
    const tokensToAdd = (timePassed / 1000) * this.refillRate;

    this.tokens = Math.min(this.maxTokens, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }

  getAvailableTokens(): number {
    this.refill();
    return Math.floor(this.tokens);
  }

  reset(): void {
    this.tokens = this.maxTokens;
    this.lastRefill = Date.now();
  }
}

export function createRateLimiter(maxTokens: number, refillRate: number): RateLimiter {
  return new RateLimiter(maxTokens, refillRate);
}

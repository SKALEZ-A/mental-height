export interface RateLimiterOptions {
  maxRequests: number;
  windowMs: number;
  keyGenerator?: (identifier: string) => string;
}

export class RateLimiter {
  private requests: Map<string, number[]>;
  private options: RateLimiterOptions;

  constructor(options: RateLimiterOptions) {
    this.requests = new Map();
    this.options = options;
  }

  async consume(identifier: string): Promise<boolean> {
    const key = this.options.keyGenerator ? this.options.keyGenerator(identifier) : identifier;
    const now = Date.now();
    const windowStart = now - this.options.windowMs;

    let timestamps = this.requests.get(key) || [];
    timestamps = timestamps.filter(timestamp => timestamp > windowStart);

    if (timestamps.length >= this.options.maxRequests) {
      this.requests.set(key, timestamps);
      return false;
    }

    timestamps.push(now);
    this.requests.set(key, timestamps);
    return true;
  }

  async getRemainingRequests(identifier: string): Promise<number> {
    const key = this.options.keyGenerator ? this.options.keyGenerator(identifier) : identifier;
    const now = Date.now();
    const windowStart = now - this.options.windowMs;

    let timestamps = this.requests.get(key) || [];
    timestamps = timestamps.filter(timestamp => timestamp > windowStart);

    return Math.max(0, this.options.maxRequests - timestamps.length);
  }

  async getResetTime(identifier: string): Promise<number> {
    const key = this.options.keyGenerator ? this.options.keyGenerator(identifier) : identifier;
    const timestamps = this.requests.get(key) || [];

    if (timestamps.length === 0) {
      return Date.now();
    }

    const oldestTimestamp = Math.min(...timestamps);
    return oldestTimestamp + this.options.windowMs;
  }

  async reset(identifier: string): Promise<void> {
    const key = this.options.keyGenerator ? this.options.keyGenerator(identifier) : identifier;
    this.requests.delete(key);
  }

  async resetAll(): Promise<void> {
    this.requests.clear();
  }

  cleanup(): void {
    const now = Date.now();
    
    for (const [key, timestamps] of this.requests.entries()) {
      const windowStart = now - this.options.windowMs;
      const validTimestamps = timestamps.filter(timestamp => timestamp > windowStart);
      
      if (validTimestamps.length === 0) {
        this.requests.delete(key);
      } else {
        this.requests.set(key, validTimestamps);
      }
    }
  }
}

export class TokenBucketRateLimiter {
  private buckets: Map<string, { tokens: number; lastRefill: number }>;
  private capacity: number;
  private refillRate: number;
  private refillInterval: number;

  constructor(capacity: number, refillRate: number, refillInterval: number = 1000) {
    this.buckets = new Map();
    this.capacity = capacity;
    this.refillRate = refillRate;
    this.refillInterval = refillInterval;
  }

  async consume(identifier: string, tokens: number = 1): Promise<boolean> {
    const bucket = this.getBucket(identifier);
    this.refillBucket(bucket);

    if (bucket.tokens >= tokens) {
      bucket.tokens -= tokens;
      return true;
    }

    return false;
  }

  private getBucket(identifier: string): { tokens: number; lastRefill: number } {
    if (!this.buckets.has(identifier)) {
      this.buckets.set(identifier, {
        tokens: this.capacity,
        lastRefill: Date.now(),
      });
    }
    return this.buckets.get(identifier)!;
  }

  private refillBucket(bucket: { tokens: number; lastRefill: number }): void {
    const now = Date.now();
    const timePassed = now - bucket.lastRefill;
    const intervalsPasssed = Math.floor(timePassed / this.refillInterval);

    if (intervalsPasssed > 0) {
      const tokensToAdd = intervalsPasssed * this.refillRate;
      bucket.tokens = Math.min(this.capacity, bucket.tokens + tokensToAdd);
      bucket.lastRefill = now;
    }
  }

  async getRemainingTokens(identifier: string): Promise<number> {
    const bucket = this.getBucket(identifier);
    this.refillBucket(bucket);
    return bucket.tokens;
  }

  async reset(identifier: string): Promise<void> {
    this.buckets.delete(identifier);
  }
}

export const createRateLimiter = (options: RateLimiterOptions): RateLimiter => {
  return new RateLimiter(options);
};

export const createTokenBucketRateLimiter = (
  capacity: number,
  refillRate: number,
  refillInterval?: number
): TokenBucketRateLimiter => {
  return new TokenBucketRateLimiter(capacity, refillRate, refillInterval);
};

export default {
  RateLimiter,
  TokenBucketRateLimiter,
  createRateLimiter,
  createTokenBucketRateLimiter,
};

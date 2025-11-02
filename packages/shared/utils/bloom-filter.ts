/**
 * Bloom Filter implementation for probabilistic set membership testing
 */

export class BloomFilter {
  private bitArray: boolean[];
  private size: number;
  private hashCount: number;

  constructor(size: number = 1000, hashCount: number = 3) {
    this.size = size;
    this.hashCount = hashCount;
    this.bitArray = new Array(size).fill(false);
  }

  private hash(value: string, seed: number): number {
    let hash = seed;
    for (let i = 0; i < value.length; i++) {
      hash = ((hash << 5) - hash) + value.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash) % this.size;
  }

  add(value: string): void {
    for (let i = 0; i < this.hashCount; i++) {
      const index = this.hash(value, i);
      this.bitArray[index] = true;
    }
  }

  contains(value: string): boolean {
    for (let i = 0; i < this.hashCount; i++) {
      const index = this.hash(value, i);
      if (!this.bitArray[index]) {
        return false;
      }
    }
    return true;
  }

  clear(): void {
    this.bitArray.fill(false);
  }

  getSize(): number {
    return this.size;
  }

  getHashCount(): number {
    return this.hashCount;
  }

  getFillRatio(): number {
    const filled = this.bitArray.filter(bit => bit).length;
    return filled / this.size;
  }

  estimateCount(): number {
    const filled = this.bitArray.filter(bit => bit).length;
    return -this.size * Math.log(1 - filled / this.size) / this.hashCount;
  }

  union(other: BloomFilter): BloomFilter {
    if (this.size !== other.size || this.hashCount !== other.hashCount) {
      throw new Error('Bloom filters must have same size and hash count');
    }

    const result = new BloomFilter(this.size, this.hashCount);
    for (let i = 0; i < this.size; i++) {
      result.bitArray[i] = this.bitArray[i] || other.bitArray[i];
    }

    return result;
  }

  intersection(other: BloomFilter): BloomFilter {
    if (this.size !== other.size || this.hashCount !== other.hashCount) {
      throw new Error('Bloom filters must have same size and hash count');
    }

    const result = new BloomFilter(this.size, this.hashCount);
    for (let i = 0; i < this.size; i++) {
      result.bitArray[i] = this.bitArray[i] && other.bitArray[i];
    }

    return result;
  }

  toJSON(): any {
    return {
      size: this.size,
      hashCount: this.hashCount,
      bitArray: this.bitArray
    };
  }

  static fromJSON(json: any): BloomFilter {
    const filter = new BloomFilter(json.size, json.hashCount);
    filter.bitArray = json.bitArray;
    return filter;
  }
}

export class CountingBloomFilter {
  private counters: number[];
  private size: number;
  private hashCount: number;

  constructor(size: number = 1000, hashCount: number = 3) {
    this.size = size;
    this.hashCount = hashCount;
    this.counters = new Array(size).fill(0);
  }

  private hash(value: string, seed: number): number {
    let hash = seed;
    for (let i = 0; i < value.length; i++) {
      hash = ((hash << 5) - hash) + value.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash) % this.size;
  }

  add(value: string): void {
    for (let i = 0; i < this.hashCount; i++) {
      const index = this.hash(value, i);
      this.counters[index]++;
    }
  }

  remove(value: string): void {
    for (let i = 0; i < this.hashCount; i++) {
      const index = this.hash(value, i);
      if (this.counters[index] > 0) {
        this.counters[index]--;
      }
    }
  }

  contains(value: string): boolean {
    for (let i = 0; i < this.hashCount; i++) {
      const index = this.hash(value, i);
      if (this.counters[index] === 0) {
        return false;
      }
    }
    return true;
  }

  clear(): void {
    this.counters.fill(0);
  }

  getSize(): number {
    return this.size;
  }

  getHashCount(): number {
    return this.hashCount;
  }
}

export function createBloomFilter(size?: number, hashCount?: number): BloomFilter {
  return new BloomFilter(size, hashCount);
}

export function createCountingBloomFilter(size?: number, hashCount?: number): CountingBloomFilter {
  return new CountingBloomFilter(size, hashCount);
}

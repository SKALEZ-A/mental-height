/**
 * Strategy pattern implementation for runtime algorithm selection
 */

export interface Strategy<TInput = any, TOutput = any> {
  execute(input: TInput): TOutput | Promise<TOutput>;
  name?: string;
  priority?: number;
}

export interface StrategyContext<TInput = any, TOutput = any> {
  setStrategy(strategy: Strategy<TInput, TOutput>): void;
  execute(input: TInput): TOutput | Promise<TOutput>;
}

export class BaseStrategyContext<TInput = any, TOutput = any> implements StrategyContext<TInput, TOutput> {
  private strategy: Strategy<TInput, TOutput> | null = null;

  constructor(strategy?: Strategy<TInput, TOutput>) {
    if (strategy) {
      this.strategy = strategy;
    }
  }

  setStrategy(strategy: Strategy<TInput, TOutput>): void {
    this.strategy = strategy;
  }

  execute(input: TInput): TOutput | Promise<TOutput> {
    if (!this.strategy) {
      throw new Error('No strategy set');
    }
    return this.strategy.execute(input);
  }

  getStrategy(): Strategy<TInput, TOutput> | null {
    return this.strategy;
  }
}

export class StrategyRegistry<TInput = any, TOutput = any> {
  private strategies = new Map<string, Strategy<TInput, TOutput>>();
  private defaultStrategy: string | null = null;

  register(name: string, strategy: Strategy<TInput, TOutput>): void {
    this.strategies.set(name, strategy);
  }

  unregister(name: string): boolean {
    return this.strategies.delete(name);
  }

  get(name: string): Strategy<TInput, TOutput> | undefined {
    return this.strategies.get(name);
  }

  has(name: string): boolean {
    return this.strategies.has(name);
  }

  setDefault(name: string): void {
    if (!this.strategies.has(name)) {
      throw new Error(`Strategy "${name}" not found`);
    }
    this.defaultStrategy = name;
  }

  getDefault(): Strategy<TInput, TOutput> | null {
    if (!this.defaultStrategy) {
      return null;
    }
    return this.strategies.get(this.defaultStrategy) || null;
  }

  list(): string[] {
    return Array.from(this.strategies.keys());
  }

  clear(): void {
    this.strategies.clear();
    this.defaultStrategy = null;
  }
}

export class ConditionalStrategyContext<TInput = any, TOutput = any> {
  private strategies: Array<{
    condition: (input: TInput) => boolean;
    strategy: Strategy<TInput, TOutput>;
  }> = [];
  private fallbackStrategy: Strategy<TInput, TOutput> | null = null;

  addStrategy(
    condition: (input: TInput) => boolean,
    strategy: Strategy<TInput, TOutput>
  ): void {
    this.strategies.push({ condition, strategy });
  }

  setFallback(strategy: Strategy<TInput, TOutput>): void {
    this.fallbackStrategy = strategy;
  }

  execute(input: TInput): TOutput | Promise<TOutput> {
    for (const { condition, strategy } of this.strategies) {
      if (condition(input)) {
        return strategy.execute(input);
      }
    }

    if (this.fallbackStrategy) {
      return this.fallbackStrategy.execute(input);
    }

    throw new Error('No matching strategy found and no fallback set');
  }
}

export class ChainedStrategyContext<TInput = any, TOutput = any> {
  private strategies: Strategy<any, any>[] = [];

  addStrategy(strategy: Strategy<any, any>): void {
    this.strategies.push(strategy);
  }

  async execute(input: TInput): Promise<TOutput> {
    let result: any = input;

    for (const strategy of this.strategies) {
      result = await strategy.execute(result);
    }

    return result as TOutput;
  }

  clear(): void {
    this.strategies = [];
  }
}

export class PriorityStrategyContext<TInput = any, TOutput = any> {
  private strategies: Array<{
    strategy: Strategy<TInput, TOutput>;
    priority: number;
  }> = [];

  addStrategy(strategy: Strategy<TInput, TOutput>, priority: number = 0): void {
    this.strategies.push({ strategy, priority });
    this.strategies.sort((a, b) => b.priority - a.priority);
  }

  async execute(input: TInput): Promise<TOutput> {
    const errors: Error[] = [];

    for (const { strategy } of this.strategies) {
      try {
        return await strategy.execute(input);
      } catch (error) {
        errors.push(error as Error);
      }
    }

    throw new Error(
      `All strategies failed: ${errors.map(e => e.message).join(', ')}`
    );
  }

  clear(): void {
    this.strategies = [];
  }
}

export class CachingStrategyContext<TInput = any, TOutput = any> {
  private strategy: Strategy<TInput, TOutput>;
  private cache = new Map<string, TOutput>();
  private keyGenerator: (input: TInput) => string;

  constructor(
    strategy: Strategy<TInput, TOutput>,
    keyGenerator: (input: TInput) => string = (input) => JSON.stringify(input)
  ) {
    this.strategy = strategy;
    this.keyGenerator = keyGenerator;
  }

  async execute(input: TInput): Promise<TOutput> {
    const key = this.keyGenerator(input);

    if (this.cache.has(key)) {
      return this.cache.get(key)!;
    }

    const result = await this.strategy.execute(input);
    this.cache.set(key, result);

    return result;
  }

  clearCache(): void {
    this.cache.clear();
  }

  getCacheSize(): number {
    return this.cache.size;
  }
}

export abstract class AbstractStrategy<TInput = any, TOutput = any> implements Strategy<TInput, TOutput> {
  public name?: string;
  public priority?: number;

  constructor(name?: string, priority?: number) {
    this.name = name;
    this.priority = priority;
  }

  abstract execute(input: TInput): TOutput | Promise<TOutput>;

  protected validate(input: TInput): void {
    // Override in subclasses for validation
  }

  protected preProcess(input: TInput): TInput {
    return input;
  }

  protected postProcess(output: TOutput): TOutput {
    return output;
  }
}

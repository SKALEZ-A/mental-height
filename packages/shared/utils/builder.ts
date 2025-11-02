/**
 * Builder pattern implementation for complex object construction
 */

export interface Builder<T> {
  build(): T;
  reset(): this;
}

export abstract class AbstractBuilder<T> implements Builder<T> {
  protected product: Partial<T> = {};

  abstract build(): T;

  reset(): this {
    this.product = {};
    return this;
  }

  protected validate(): void {
    // Override in subclasses for validation
  }

  protected getProduct(): Partial<T> {
    return this.product;
  }
}

export class FluentBuilder<T> {
  private product: Partial<T> = {};
  private validators: Array<(product: Partial<T>) => void> = [];

  set<K extends keyof T>(key: K, value: T[K]): this {
    this.product[key] = value;
    return this;
  }

  setIf<K extends keyof T>(condition: boolean, key: K, value: T[K]): this {
    if (condition) {
      this.product[key] = value;
    }
    return this;
  }

  setMultiple(values: Partial<T>): this {
    Object.assign(this.product, values);
    return this;
  }

  addValidator(validator: (product: Partial<T>) => void): this {
    this.validators.push(validator);
    return this;
  }

  build(): T {
    this.validators.forEach(validator => validator(this.product));
    return this.product as T;
  }

  reset(): this {
    this.product = {};
    return this;
  }

  clone(): FluentBuilder<T> {
    const builder = new FluentBuilder<T>();
    builder.product = { ...this.product };
    builder.validators = [...this.validators];
    return builder;
  }
}

export class DirectorBuilder<T> {
  private builder: Builder<T>;
  private steps: Array<(builder: any) => void> = [];

  constructor(builder: Builder<T>) {
    this.builder = builder;
  }

  addStep(step: (builder: any) => void): this {
    this.steps.push(step);
    return this;
  }

  construct(): T {
    this.builder.reset();
    this.steps.forEach(step => step(this.builder));
    return this.builder.build();
  }

  reset(): this {
    this.steps = [];
    return this;
  }
}

export class ChainableBuilder<T> {
  private product: Partial<T> = {};
  private transformers: Array<(product: Partial<T>) => Partial<T>> = [];

  set<K extends keyof T>(key: K, value: T[K]): this {
    this.product[key] = value;
    return this;
  }

  transform(transformer: (product: Partial<T>) => Partial<T>): this {
    this.transformers.push(transformer);
    return this;
  }

  build(): T {
    let result = { ...this.product };
    
    for (const transformer of this.transformers) {
      result = transformer(result);
    }

    return result as T;
  }

  reset(): this {
    this.product = {};
    this.transformers = [];
    return this;
  }
}

export class ConditionalBuilder<T> {
  private product: Partial<T> = {};
  private conditions: Array<{
    condition: () => boolean;
    action: (product: Partial<T>) => void;
  }> = [];

  set<K extends keyof T>(key: K, value: T[K]): this {
    this.product[key] = value;
    return this;
  }

  when(condition: () => boolean, action: (product: Partial<T>) => void): this {
    this.conditions.push({ condition, action });
    return this;
  }

  build(): T {
    const result = { ...this.product };

    for (const { condition, action } of this.conditions) {
      if (condition()) {
        action(result);
      }
    }

    return result as T;
  }

  reset(): this {
    this.product = {};
    this.conditions = [];
    return this;
  }
}

export function createBuilder<T>(): FluentBuilder<T> {
  return new FluentBuilder<T>();
}

export function createDirector<T>(builder: Builder<T>): DirectorBuilder<T> {
  return new DirectorBuilder<T>(builder);
}

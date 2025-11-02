export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const retry = async <T>(
  fn: () => Promise<T>,
  options: {
    retries?: number;
    delay?: number;
    backoff?: boolean;
  } = {}
): Promise<T> => {
  const { retries = 3, delay = 1000, backoff = true } = options;

  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === retries - 1) throw error;
      const waitTime = backoff ? delay * Math.pow(2, i) : delay;
      await sleep(waitTime);
    }
  }

  throw new Error('Retry failed');
};

export const timeout = <T>(
  promise: Promise<T>,
  ms: number,
  errorMessage: string = 'Operation timed out'
): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(errorMessage)), ms)
    ),
  ]);
};

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean = false;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};

export const parallel = async <T>(
  tasks: (() => Promise<T>)[],
  concurrency: number = 5
): Promise<T[]> => {
  const results: T[] = [];
  const executing: Promise<void>[] = [];

  for (const task of tasks) {
    const promise = task().then(result => {
      results.push(result);
    });

    executing.push(promise);

    if (executing.length >= concurrency) {
      await Promise.race(executing);
      executing.splice(
        executing.findIndex(p => p === promise),
        1
      );
    }
  }

  await Promise.all(executing);
  return results;
};

export const queue = <T, R>(
  worker: (item: T) => Promise<R>,
  concurrency: number = 1
): {
  push: (item: T) => Promise<R>;
  size: () => number;
} => {
  const items: T[] = [];
  const results: Map<T, Promise<R>> = new Map();
  let running = 0;

  const process = async () => {
    if (running >= concurrency || items.length === 0) return;

    running++;
    const item = items.shift()!;
    const promise = worker(item);
    results.set(item, promise);

    try {
      await promise;
    } finally {
      running--;
      results.delete(item);
      process();
    }
  };

  return {
    push: (item: T): Promise<R> => {
      items.push(item);
      const promise = new Promise<R>((resolve, reject) => {
        const check = setInterval(() => {
          const result = results.get(item);
          if (result) {
            clearInterval(check);
            result.then(resolve).catch(reject);
          }
        }, 10);
      });
      process();
      return promise;
    },
    size: () => items.length + running,
  };
};

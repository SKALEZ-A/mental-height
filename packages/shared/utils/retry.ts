export interface RetryOptions {
  maxAttempts?: number;
  delay?: number;
  backoff?: 'fixed' | 'exponential' | 'linear';
  maxDelay?: number;
  onRetry?: (attempt: number, error: Error) => void;
  shouldRetry?: (error: Error) => boolean;
}

export const retry = async <T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> => {
  const {
    maxAttempts = 3,
    delay = 1000,
    backoff = 'exponential',
    maxDelay = 30000,
    onRetry,
    shouldRetry = () => true,
  } = options;

  let lastError: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt === maxAttempts || !shouldRetry(lastError)) {
        throw lastError;
      }

      const waitTime = calculateDelay(attempt, delay, backoff, maxDelay);

      if (onRetry) {
        onRetry(attempt, lastError);
      }

      await sleep(waitTime);
    }
  }

  throw lastError!;
};

const calculateDelay = (
  attempt: number,
  baseDelay: number,
  backoff: 'fixed' | 'exponential' | 'linear',
  maxDelay: number
): number => {
  let delay: number;

  switch (backoff) {
    case 'fixed':
      delay = baseDelay;
      break;
    case 'exponential':
      delay = baseDelay * Math.pow(2, attempt - 1);
      break;
    case 'linear':
      delay = baseDelay * attempt;
      break;
    default:
      delay = baseDelay;
  }

  return Math.min(delay, maxDelay);
};

const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const retryWithJitter = async <T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> => {
  return retry(fn, {
    ...options,
    delay: options.delay ? options.delay + Math.random() * 1000 : 1000,
  });
};

export const retryOnNetworkError = async <T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> => {
  return retry(fn, {
    ...options,
    shouldRetry: (error: Error) => {
      const networkErrors = ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ENETUNREACH'];
      return networkErrors.some(code => error.message.includes(code));
    },
  });
};

export const retryOnStatusCode = async <T>(
  fn: () => Promise<T>,
  statusCodes: number[],
  options: RetryOptions = {}
): Promise<T> => {
  return retry(fn, {
    ...options,
    shouldRetry: (error: any) => {
      return statusCodes.includes(error.statusCode || error.status);
    },
  });
};

export default {
  retry,
  retryWithJitter,
  retryOnNetworkError,
  retryOnStatusCode,
};

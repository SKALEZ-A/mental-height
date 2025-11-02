export class BatchProcessor {
  async processBatch<T, R>(
    items: T[],
    processor: (item: T) => Promise<R>,
    batchSize: number = 10
  ): Promise<R[]> {
    const results: R[] = [];

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map(processor));
      results.push(...batchResults);
    }

    return results;
  }

  async processBatchSequential<T, R>(
    items: T[],
    processor: (item: T) => Promise<R>
  ): Promise<R[]> {
    const results: R[] = [];

    for (const item of items) {
      const result = await processor(item);
      results.push(result);
    }

    return results;
  }

  async processBatchWithRetry<T, R>(
    items: T[],
    processor: (item: T) => Promise<R>,
    maxRetries: number = 3,
    batchSize: number = 10
  ): Promise<Array<{ item: T; result?: R; error?: Error }>> {
    const results: Array<{ item: T; result?: R; error?: Error }> = [];

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      
      const batchResults = await Promise.allSettled(
        batch.map(async (item) => {
          let lastError: Error | undefined;
          
          for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
              const result = await processor(item);
              return { item, result };
            } catch (error) {
              lastError = error as Error;
              if (attempt < maxRetries) {
                await this.delay(Math.pow(2, attempt) * 1000);
              }
            }
          }
          
          return { item, error: lastError };
        })
      );

      batchResults.forEach((result) => {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        }
      });
    }

    return results;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    
    return chunks;
  }
}

export const batchProcessor = new BatchProcessor();

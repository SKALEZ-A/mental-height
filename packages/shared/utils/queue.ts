import Bull, { Queue, Job, JobOptions } from 'bull';
import { logger } from './logger';

export interface QueueConfig {
  redis: {
    host: string;
    port: number;
    password?: string;
  };
  defaultJobOptions?: JobOptions;
}

export class QueueManager {
  private queues: Map<string, Queue> = new Map();
  private config: QueueConfig;

  constructor(config?: QueueConfig) {
    this.config = config || {
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    };
  }

  createQueue(name: string): Queue {
    if (this.queues.has(name)) {
      return this.queues.get(name)!;
    }

    const queue = new Bull(name, {
      redis: this.config.redis,
      defaultJobOptions: this.config.defaultJobOptions,
    });

    queue.on('error', (error) => {
      logger.error(`Queue ${name} error: ${error.message}`);
    });

    queue.on('failed', (job, error) => {
      logger.error(`Job ${job.id} in queue ${name} failed: ${error.message}`);
    });

    this.queues.set(name, queue);
    return queue;
  }

  getQueue(name: string): Queue | undefined {
    return this.queues.get(name);
  }

  async addJob(queueName: string, data: any, options?: JobOptions): Promise<Job> {
    const queue = this.getQueue(queueName) || this.createQueue(queueName);
    return await queue.add(data, options);
  }

  async processQueue(
    queueName: string,
    processor: (job: Job) => Promise<any>,
    concurrency: number = 1
  ): Promise<void> {
    const queue = this.getQueue(queueName) || this.createQueue(queueName);
    queue.process(concurrency, processor);
  }

  async closeQueue(name: string): Promise<void> {
    const queue = this.queues.get(name);
    if (queue) {
      await queue.close();
      this.queues.delete(name);
    }
  }

  async closeAllQueues(): Promise<void> {
    const closePromises = Array.from(this.queues.values()).map(queue => queue.close());
    await Promise.all(closePromises);
    this.queues.clear();
  }
}

export const queueManager = new QueueManager();

import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.WORKFLOW_ENGINE_PORT || '3200', 10),
  environment: process.env.NODE_ENV || 'development',

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '2', 10),
  },

  workflow: {
    defaultTimeout: parseInt(process.env.WORKFLOW_TIMEOUT || '300000', 10),
    maxConcurrentWorkflows: parseInt(process.env.MAX_CONCURRENT_WORKFLOWS || '100', 10),
  },

  task: {
    defaultTimeout: parseInt(process.env.TASK_TIMEOUT || '60000', 10),
    defaultRetries: parseInt(process.env.TASK_RETRIES || '3', 10),
    defaultRetryDelay: parseInt(process.env.TASK_RETRY_DELAY || '1000', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};

import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.EVENT_BUS_PORT || '3100', 10),
  environment: process.env.NODE_ENV || 'development',

  kafka: {
    brokers: process.env.KAFKA_BROKERS?.split(',') || ['localhost:9092'],
    clientId: process.env.KAFKA_CLIENT_ID || 'event-bus',
    groupId: process.env.KAFKA_GROUP_ID || 'event-bus-group',
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '1', 10),
  },

  eventStore: {
    maxEvents: parseInt(process.env.EVENT_STORE_MAX_EVENTS || '100000', 10),
    snapshotInterval: parseInt(process.env.SNAPSHOT_INTERVAL || '100', 10),
  },

  processor: {
    batchSize: parseInt(process.env.PROCESSOR_BATCH_SIZE || '100', 10),
    processingInterval: parseInt(process.env.PROCESSOR_INTERVAL || '1000', 10),
    maxConcurrency: parseInt(process.env.PROCESSOR_CONCURRENCY || '10', 10),
  },

  saga: {
    defaultTimeout: parseInt(process.env.SAGA_TIMEOUT || '300000', 10), // 5 minutes
    monitorInterval: parseInt(process.env.SAGA_MONITOR_INTERVAL || '10000', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};

import express, { Application } from 'express';
import { EventBus } from './core/EventBus';
import { EventStore } from './core/EventStore';
import { EventProcessor } from './core/EventProcessor';
import { SagaOrchestrator } from './core/SagaOrchestrator';
import { logger } from './utils/logger';
import { config } from './config';
import { healthRouter } from './routes/health';
import { eventsRouter } from './routes/events';
import { sagasRouter } from './routes/sagas';

const app: Application = express();
const PORT = config.port || 3100;

app.use(express.json());

// Initialize core components
const eventStore = new EventStore();
const eventBus = new EventBus(eventStore);
const eventProcessor = new EventProcessor(eventBus, eventStore);
const sagaOrchestrator = new SagaOrchestrator(eventBus, eventStore);

// Make components available to routes
app.locals.eventBus = eventBus;
app.locals.eventStore = eventStore;
app.locals.eventProcessor = eventProcessor;
app.locals.sagaOrchestrator = sagaOrchestrator;

// Routes
app.use('/health', healthRouter);
app.use('/events', eventsRouter);
app.use('/sagas', sagasRouter);

// Start event processor
eventProcessor.start();

// Start saga orchestrator
sagaOrchestrator.start();

const server = app.listen(PORT, () => {
  logger.info(`Event Bus Service running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM signal received');
  eventProcessor.stop();
  sagaOrchestrator.stop();
  await eventBus.disconnect();
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

export default app;

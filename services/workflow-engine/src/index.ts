import express, { Application } from 'express';
import { WorkflowEngine } from './core/WorkflowEngine';
import { WorkflowRegistry } from './core/WorkflowRegistry';
import { TaskExecutor } from './core/TaskExecutor';
import { SchedulerService } from './services/SchedulerService';
import { logger } from './utils/logger';
import { config } from './config';
import { healthRouter } from './routes/health';
import { workflowsRouter } from './routes/workflows';
import { tasksRouter } from './routes/tasks';

const app: Application = express();
const PORT = config.port || 3200;

app.use(express.json());

// Initialize core components
const workflowRegistry = new WorkflowRegistry();
const taskExecutor = new TaskExecutor();
const workflowEngine = new WorkflowEngine(workflowRegistry, taskExecutor);
const schedulerService = new SchedulerService(workflowEngine);

// Make components available to routes
app.locals.workflowEngine = workflowEngine;
app.locals.workflowRegistry = workflowRegistry;
app.locals.taskExecutor = taskExecutor;
app.locals.schedulerService = schedulerService;

// Routes
app.use('/health', healthRouter);
app.use('/workflows', workflowsRouter);
app.use('/tasks', tasksRouter);

// Start workflow engine
workflowEngine.start();

// Start scheduler
schedulerService.start();

const server = app.listen(PORT, () => {
  logger.info(`Workflow Engine running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM signal received');
  workflowEngine.stop();
  schedulerService.stop();
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

export default app;

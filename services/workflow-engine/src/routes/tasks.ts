import { Router, Request, Response } from 'express';
import { builtInHandlers } from '../core/TaskExecutor';

export const tasksRouter = Router();

// Register task handler
tasksRouter.post('/handlers', (req: Request, res: Response) => {
  try {
    const { taskType, handler } = req.body;
    const taskExecutor = req.app.locals.taskExecutor;

    // In a real implementation, you'd need to properly serialize/deserialize the handler
    // For now, we'll just register built-in handlers
    if (builtInHandlers[taskType as keyof typeof builtInHandlers]) {
      taskExecutor.registerHandler(taskType, builtInHandlers[taskType as keyof typeof builtInHandlers]);
      res.status(201).json({ success: true, taskType });
    } else {
      res.status(400).json({ error: 'Handler not found in built-in handlers' });
    }
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get registered task types
workflowsRouter.get('/handlers', (req: Request, res: Response) => {
  try {
    const taskExecutor = req.app.locals.taskExecutor;
    const types = taskExecutor.getRegisteredTypes();

    res.json({ types, count: types.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Execute task directly (for testing)
tasksRouter.post('/execute', async (req: Request, res: Response) => {
  try {
    const { taskType, input, config } = req.body;
    const taskExecutor = req.app.locals.taskExecutor;

    const result = await taskExecutor.executeTask(taskType, input, config);

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Unregister task handler
tasksRouter.delete('/handlers/:taskType', (req: Request, res: Response) => {
  try {
    const { taskType } = req.params;
    const taskExecutor = req.app.locals.taskExecutor;

    taskExecutor.unregisterHandler(taskType);

    res.json({ success: true, message: 'Handler unregistered' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

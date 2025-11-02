import { Router, Request, Response } from 'express';

export const healthRouter = Router();

healthRouter.get('/', (req: Request, res: Response) => {
  const workflowEngine = req.app.locals.workflowEngine;
  const workflowRegistry = req.app.locals.workflowRegistry;
  const schedulerService = req.app.locals.schedulerService;

  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    workflowEngine: workflowEngine.getStats(),
    workflowRegistry: workflowRegistry.getStats(),
    scheduler: schedulerService.getStats(),
  });
});

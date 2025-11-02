import { Router, Request, Response } from 'express';

export const healthRouter = Router();

healthRouter.get('/', (req: Request, res: Response) => {
  const eventBus = req.app.locals.eventBus;
  const eventStore = req.app.locals.eventStore;
  const eventProcessor = req.app.locals.eventProcessor;
  const sagaOrchestrator = req.app.locals.sagaOrchestrator;

  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    eventBus: eventBus.getStats(),
    eventStore: eventStore.getStats(),
    eventProcessor: eventProcessor.getStats(),
    sagaOrchestrator: sagaOrchestrator.getStats(),
  });
});

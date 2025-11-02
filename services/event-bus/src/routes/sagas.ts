import { Router, Request, Response } from 'express';
import { SagaStatus } from '../core/SagaOrchestrator';

export const sagasRouter = Router();

sagasRouter.post('/start', async (req: Request, res: Response) => {
  try {
    const { sagaName, data } = req.body;
    const sagaOrchestrator = req.app.locals.sagaOrchestrator;

    const instanceId = await sagaOrchestrator.startSaga(sagaName, data);

    res.status(201).json({ success: true, instanceId });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

sagasRouter.get('/:instanceId', (req: Request, res: Response) => {
  try {
    const { instanceId } = req.params;
    const sagaOrchestrator = req.app.locals.sagaOrchestrator;

    const instance = sagaOrchestrator.getSagaInstance(instanceId);
    if (!instance) {
      return res.status(404).json({ error: 'Saga instance not found' });
    }

    res.json(instance);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

sagasRouter.get('/', (req: Request, res: Response) => {
  try {
    const { status, sagaName } = req.query;
    const sagaOrchestrator = req.app.locals.sagaOrchestrator;

    let instances;
    if (status) {
      instances = sagaOrchestrator.getInstancesByStatus(status as SagaStatus);
    } else if (sagaName) {
      instances = sagaOrchestrator.getInstancesBySaga(sagaName as string);
    } else {
      instances = sagaOrchestrator.getAllInstances();
    }

    res.json({ instances, count: instances.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

sagasRouter.post('/:instanceId/retry', async (req: Request, res: Response) => {
  try {
    const { instanceId } = req.params;
    const sagaOrchestrator = req.app.locals.sagaOrchestrator;

    await sagaOrchestrator.retrySaga(instanceId);

    res.json({ success: true, message: 'Saga retried' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

sagasRouter.get('/stats/overview', (req: Request, res: Response) => {
  try {
    const sagaOrchestrator = req.app.locals.sagaOrchestrator;
    const stats = sagaOrchestrator.getStats();

    res.json(stats);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

sagasRouter.delete('/completed', (req: Request, res: Response) => {
  try {
    const sagaOrchestrator = req.app.locals.sagaOrchestrator;
    sagaOrchestrator.clearCompletedInstances();

    res.json({ success: true, message: 'Completed instances cleared' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

import { Router, Request, Response } from 'express';
import { createEvent } from '../core/EventBus';

export const eventsRouter = Router();

eventsRouter.post('/publish', async (req: Request, res: Response) => {
  try {
    const { type, aggregateId, aggregateType, payload, metadata } = req.body;
    const eventBus = req.app.locals.eventBus;

    const event = createEvent(type, aggregateId, aggregateType, payload, metadata);
    await eventBus.publish(event);

    res.status(201).json({ success: true, eventId: event.id });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

eventsRouter.post('/publish-batch', async (req: Request, res: Response) => {
  try {
    const { events } = req.body;
    const eventBus = req.app.locals.eventBus;

    const eventObjects = events.map((e: any) =>
      createEvent(e.type, e.aggregateId, e.aggregateType, e.payload, e.metadata)
    );

    await eventBus.publishBatch(eventObjects);

    res.status(201).json({ success: true, count: eventObjects.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

eventsRouter.get('/:eventId', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const eventStore = req.app.locals.eventStore;

    const event = await eventStore.getById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json(event);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

eventsRouter.get('/aggregate/:aggregateId', async (req: Request, res: Response) => {
  try {
    const { aggregateId } = req.params;
    const { fromVersion } = req.query;
    const eventStore = req.app.locals.eventStore;

    const events = await eventStore.getByAggregateId(
      aggregateId,
      fromVersion ? parseInt(fromVersion as string) : undefined
    );

    res.json({ events, count: events.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

eventsRouter.get('/type/:eventType', async (req: Request, res: Response) => {
  try {
    const { eventType } = req.params;
    const { limit } = req.query;
    const eventStore = req.app.locals.eventStore;

    const events = await eventStore.getByType(
      eventType,
      limit ? parseInt(limit as string) : undefined
    );

    res.json({ events, count: events.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

eventsRouter.post('/query', async (req: Request, res: Response) => {
  try {
    const query = req.body;
    const eventStore = req.app.locals.eventStore;

    const events = await eventStore.query(query);

    res.json({ events, count: events.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

eventsRouter.post('/replay/:eventId', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const eventBus = req.app.locals.eventBus;

    await eventBus.replayEvent(eventId);

    res.json({ success: true, message: 'Event replayed' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

eventsRouter.get('/dead-letter-queue', (req: Request, res: Response) => {
  try {
    const eventBus = req.app.locals.eventBus;
    const dlq = eventBus.getDeadLetterQueue();

    res.json({ events: dlq, count: dlq.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

eventsRouter.delete('/dead-letter-queue', (req: Request, res: Response) => {
  try {
    const eventBus = req.app.locals.eventBus;
    eventBus.clearDeadLetterQueue();

    res.json({ success: true, message: 'Dead letter queue cleared' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

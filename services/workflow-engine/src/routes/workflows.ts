import { Router, Request, Response } from 'express';
import { WorkflowStatus } from '../core/WorkflowEngine';

export const workflowsRouter = Router();

// Register workflow definition
workflowsRouter.post('/definitions', (req: Request, res: Response) => {
  try {
    const workflow = req.body;
    const workflowRegistry = req.app.locals.workflowRegistry;

    workflowRegistry.registerWorkflow(workflow);

    res.status(201).json({ success: true, workflowId: workflow.id });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get workflow definition
workflowsRouter.get('/definitions/:workflowId', (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;
    const { version } = req.query;
    const workflowRegistry = req.app.locals.workflowRegistry;

    const workflow = workflowRegistry.getWorkflow(workflowId, version as string);
    if (!workflow) {
      return res.status(404).json({ error: 'Workflow not found' });
    }

    res.json(workflow);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get all workflow definitions
workflowsRouter.get('/definitions', (req: Request, res: Response) => {
  try {
    const workflowRegistry = req.app.locals.workflowRegistry;
    const workflows = workflowRegistry.getAllWorkflows();

    res.json({ workflows, count: workflows.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update workflow definition
workflowsRouter.put('/definitions/:workflowId', (req: Request, res: Response) => {
  try {
    const workflow = req.body;
    const workflowRegistry = req.app.locals.workflowRegistry;

    workflowRegistry.updateWorkflow(workflow);

    res.json({ success: true, workflowId: workflow.id });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete workflow definition
workflowsRouter.delete('/definitions/:workflowId', (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;
    const { version } = req.query;
    const workflowRegistry = req.app.locals.workflowRegistry;

    workflowRegistry.deleteWorkflow(workflowId, version as string);

    res.json({ success: true, message: 'Workflow deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Start workflow instance
workflowsRouter.post('/instances', async (req: Request, res: Response) => {
  try {
    const { workflowId, context, metadata } = req.body;
    const workflowEngine = req.app.locals.workflowEngine;

    const instanceId = await workflowEngine.startWorkflow(workflowId, context, metadata);

    res.status(201).json({ success: true, instanceId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get workflow instance
workflowsRouter.get('/instances/:instanceId', (req: Request, res: Response) => {
  try {
    const { instanceId } = req.params;
    const workflowEngine = req.app.locals.workflowEngine;

    const instance = workflowEngine.getWorkflowInstance(instanceId);
    if (!instance) {
      return res.status(404).json({ error: 'Workflow instance not found' });
    }

    res.json(instance);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get all workflow instances
workflowsRouter.get('/instances', (req: Request, res: Response) => {
  try {
    const { status, workflowId } = req.query;
    const workflowEngine = req.app.locals.workflowEngine;

    let instances;
    if (status) {
      instances = workflowEngine.getInstancesByStatus(status as WorkflowStatus);
    } else if (workflowId) {
      instances = workflowEngine.getInstancesByWorkflow(workflowId as string);
    } else {
      instances = workflowEngine.getAllInstances();
    }

    res.json({ instances, count: instances.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Pause workflow instance
workflowsRouter.post('/instances/:instanceId/pause', async (req: Request, res: Response) => {
  try {
    const { instanceId } = req.params;
    const workflowEngine = req.app.locals.workflowEngine;

    await workflowEngine.pauseWorkflow(instanceId);

    res.json({ success: true, message: 'Workflow paused' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Resume workflow instance
workflowsRouter.post('/instances/:instanceId/resume', async (req: Request, res: Response) => {
  try {
    const { instanceId } = req.params;
    const workflowEngine = req.app.locals.workflowEngine;

    await workflowEngine.resumeWorkflow(instanceId);

    res.json({ success: true, message: 'Workflow resumed' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Cancel workflow instance
workflowsRouter.post('/instances/:instanceId/cancel', async (req: Request, res: Response) => {
  try {
    const { instanceId } = req.params;
    const workflowEngine = req.app.locals.workflowEngine;

    await workflowEngine.cancelWorkflow(instanceId);

    res.json({ success: true, message: 'Workflow cancelled' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Clear completed instances
workflowsRouter.delete('/instances/completed', (req: Request, res: Response) => {
  try {
    const workflowEngine = req.app.locals.workflowEngine;
    workflowEngine.clearCompletedInstances();

    res.json({ success: true, message: 'Completed instances cleared' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Schedule workflow
workflowsRouter.post('/schedules', (req: Request, res: Response) => {
  try {
    const { workflowId, cronExpression, context, metadata } = req.body;
    const schedulerService = req.app.locals.schedulerService;

    const scheduleId = schedulerService.scheduleWorkflow(workflowId, cronExpression, context, metadata);

    res.status(201).json({ success: true, scheduleId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get schedule
workflowsRouter.get('/schedules/:scheduleId', (req: Request, res: Response) => {
  try {
    const { scheduleId } = req.params;
    const schedulerService = req.app.locals.schedulerService;

    const schedule = schedulerService.getSchedule(scheduleId);
    if (!schedule) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    res.json(schedule);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get all schedules
workflowsRouter.get('/schedules', (req: Request, res: Response) => {
  try {
    const { workflowId } = req.query;
    const schedulerService = req.app.locals.schedulerService;

    let schedules;
    if (workflowId) {
      schedules = schedulerService.getSchedulesByWorkflow(workflowId as string);
    } else {
      schedules = schedulerService.getAllSchedules();
    }

    res.json({ schedules, count: schedules.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update schedule
workflowsRouter.put('/schedules/:scheduleId', (req: Request, res: Response) => {
  try {
    const { scheduleId } = req.params;
    const updates = req.body;
    const schedulerService = req.app.locals.schedulerService;

    schedulerService.updateSchedule(scheduleId, updates);

    res.json({ success: true, message: 'Schedule updated' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete schedule
workflowsRouter.delete('/schedules/:scheduleId', (req: Request, res: Response) => {
  try {
    const { scheduleId } = req.params;
    const schedulerService = req.app.locals.schedulerService;

    schedulerService.unscheduleWorkflow(scheduleId);

    res.json({ success: true, message: 'Schedule deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Enable schedule
workflowsRouter.post('/schedules/:scheduleId/enable', (req: Request, res: Response) => {
  try {
    const { scheduleId } = req.params;
    const schedulerService = req.app.locals.schedulerService;

    schedulerService.enableSchedule(scheduleId);

    res.json({ success: true, message: 'Schedule enabled' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Disable schedule
workflowsRouter.post('/schedules/:scheduleId/disable', (req: Request, res: Response) => {
  try {
    const { scheduleId } = req.params;
    const schedulerService = req.app.locals.schedulerService;

    schedulerService.disableSchedule(scheduleId);

    res.json({ success: true, message: 'Schedule disabled' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

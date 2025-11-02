import { CronJob } from 'cron';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';
import { WorkflowEngine } from '../core/WorkflowEngine';

export interface ScheduledWorkflow {
  id: string;
  workflowId: string;
  cronExpression: string;
  context: Record<string, any>;
  enabled: boolean;
  lastRun?: number;
  nextRun?: number;
  runCount: number;
  metadata?: Record<string, any>;
}

export class SchedulerService {
  private workflowEngine: WorkflowEngine;
  private schedules: Map<string, ScheduledWorkflow> = new Map();
  private jobs: Map<string, CronJob> = new Map();
  private running: boolean = false;

  constructor(workflowEngine: WorkflowEngine) {
    this.workflowEngine = workflowEngine;
  }

  public scheduleWorkflow(
    workflowId: string,
    cronExpression: string,
    context: Record<string, any> = {},
    metadata?: Record<string, any>
  ): string {
    const scheduleId = uuidv4();

    const schedule: ScheduledWorkflow = {
      id: scheduleId,
      workflowId,
      cronExpression,
      context,
      enabled: true,
      runCount: 0,
      metadata,
    };

    this.schedules.set(scheduleId, schedule);

    if (this.running) {
      this.createJob(schedule);
    }

    logger.info(`Workflow ${workflowId} scheduled with cron: ${cronExpression}`);
    return scheduleId;
  }

  private createJob(schedule: ScheduledWorkflow): void {
    try {
      const job = new CronJob(
        schedule.cronExpression,
        async () => {
          if (!schedule.enabled) return;

          try {
            logger.info(`Executing scheduled workflow: ${schedule.workflowId}`);
            
            const instanceId = await this.workflowEngine.startWorkflow(
              schedule.workflowId,
              schedule.context,
              {
                ...schedule.metadata,
                scheduledBy: schedule.id,
                scheduledAt: Date.now(),
              }
            );

            schedule.lastRun = Date.now();
            schedule.runCount++;

            logger.info(`Scheduled workflow ${schedule.workflowId} started with instance: ${instanceId}`);
          } catch (error: any) {
            logger.error(`Error executing scheduled workflow ${schedule.workflowId}:`, error);
          }
        },
        null,
        true,
        'UTC'
      );

      this.jobs.set(schedule.id, job);
      schedule.nextRun = job.nextDate().toMillis();
    } catch (error: any) {
      logger.error(`Error creating cron job for schedule ${schedule.id}:`, error);
    }
  }

  public unscheduleWorkflow(scheduleId: string): void {
    const job = this.jobs.get(scheduleId);
    if (job) {
      job.stop();
      this.jobs.delete(scheduleId);
    }

    this.schedules.delete(scheduleId);
    logger.info(`Schedule ${scheduleId} removed`);
  }

  public enableSchedule(scheduleId: string): void {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) {
      throw new Error(`Schedule ${scheduleId} not found`);
    }

    schedule.enabled = true;
    logger.info(`Schedule ${scheduleId} enabled`);
  }

  public disableSchedule(scheduleId: string): void {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) {
      throw new Error(`Schedule ${scheduleId} not found`);
    }

    schedule.enabled = false;
    logger.info(`Schedule ${scheduleId} disabled`);
  }

  public getSchedule(scheduleId: string): ScheduledWorkflow | undefined {
    return this.schedules.get(scheduleId);
  }

  public getAllSchedules(): ScheduledWorkflow[] {
    return Array.from(this.schedules.values());
  }

  public getSchedulesByWorkflow(workflowId: string): ScheduledWorkflow[] {
    return Array.from(this.schedules.values()).filter(s => s.workflowId === workflowId);
  }

  public updateSchedule(
    scheduleId: string,
    updates: Partial<Pick<ScheduledWorkflow, 'cronExpression' | 'context' | 'metadata'>>
  ): void {
    const schedule = this.schedules.get(scheduleId);
    if (!schedule) {
      throw new Error(`Schedule ${scheduleId} not found`);
    }

    // Update schedule
    if (updates.cronExpression) {
      schedule.cronExpression = updates.cronExpression;
      
      // Recreate job with new cron expression
      const job = this.jobs.get(scheduleId);
      if (job) {
        job.stop();
        this.jobs.delete(scheduleId);
      }
      
      if (this.running) {
        this.createJob(schedule);
      }
    }

    if (updates.context) {
      schedule.context = updates.context;
    }

    if (updates.metadata) {
      schedule.metadata = updates.metadata;
    }

    logger.info(`Schedule ${scheduleId} updated`);
  }

  public start(): void {
    if (this.running) {
      logger.warn('Scheduler service already running');
      return;
    }

    this.running = true;

    // Create jobs for all schedules
    this.schedules.forEach(schedule => {
      this.createJob(schedule);
    });

    logger.info(`Scheduler service started with ${this.schedules.size} schedules`);
  }

  public stop(): void {
    if (!this.running) {
      logger.warn('Scheduler service not running');
      return;
    }

    this.running = false;

    // Stop all jobs
    this.jobs.forEach(job => job.stop());
    this.jobs.clear();

    logger.info('Scheduler service stopped');
  }

  public getStats(): {
    totalSchedules: number;
    enabledSchedules: number;
    disabledSchedules: number;
    totalRuns: number;
    schedulesByWorkflow: Record<string, number>;
  } {
    const schedules = Array.from(this.schedules.values());
    
    const enabledSchedules = schedules.filter(s => s.enabled).length;
    const disabledSchedules = schedules.length - enabledSchedules;
    const totalRuns = schedules.reduce((sum, s) => sum + s.runCount, 0);

    const schedulesByWorkflow: Record<string, number> = {};
    schedules.forEach(schedule => {
      schedulesByWorkflow[schedule.workflowId] = (schedulesByWorkflow[schedule.workflowId] || 0) + 1;
    });

    return {
      totalSchedules: schedules.length,
      enabledSchedules,
      disabledSchedules,
      totalRuns,
      schedulesByWorkflow,
    };
  }
}

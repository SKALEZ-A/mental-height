import cron from 'node-cron';
import { logger } from './logger';

export interface ScheduledTask {
  id: string;
  schedule: string;
  task: () => Promise<void> | void;
  enabled: boolean;
}

export class TaskScheduler {
  private tasks: Map<string, { task: ScheduledTask; cronTask: cron.ScheduledTask }> = new Map();

  scheduleTask(id: string, schedule: string, task: () => Promise<void> | void): void {
    if (this.tasks.has(id)) {
      logger.warn(`Task ${id} already exists. Removing old task.`);
      this.removeTask(id);
    }

    const cronTask = cron.schedule(schedule, async () => {
      try {
        logger.info(`Executing scheduled task: ${id}`);
        await task();
        logger.info(`Completed scheduled task: ${id}`);
      } catch (error) {
        logger.error(`Error in scheduled task ${id}: ${error}`);
      }
    }, {
      scheduled: true,
    });

    this.tasks.set(id, {
      task: { id, schedule, task, enabled: true },
      cronTask,
    });

    logger.info(`Scheduled task ${id} with schedule: ${schedule}`);
  }

  removeTask(id: string): boolean {
    const taskEntry = this.tasks.get(id);
    if (taskEntry) {
      taskEntry.cronTask.stop();
      this.tasks.delete(id);
      logger.info(`Removed scheduled task: ${id}`);
      return true;
    }
    return false;
  }

  pauseTask(id: string): boolean {
    const taskEntry = this.tasks.get(id);
    if (taskEntry) {
      taskEntry.cronTask.stop();
      taskEntry.task.enabled = false;
      logger.info(`Paused scheduled task: ${id}`);
      return true;
    }
    return false;
  }

  resumeTask(id: string): boolean {
    const taskEntry = this.tasks.get(id);
    if (taskEntry) {
      taskEntry.cronTask.start();
      taskEntry.task.enabled = true;
      logger.info(`Resumed scheduled task: ${id}`);
      return true;
    }
    return false;
  }

  getTask(id: string): ScheduledTask | undefined {
    return this.tasks.get(id)?.task;
  }

  getAllTasks(): ScheduledTask[] {
    return Array.from(this.tasks.values()).map(entry => entry.task);
  }

  stopAll(): void {
    for (const [id, entry] of this.tasks.entries()) {
      entry.cronTask.stop();
      logger.info(`Stopped scheduled task: ${id}`);
    }
  }

  startAll(): void {
    for (const [id, entry] of this.tasks.entries()) {
      if (entry.task.enabled) {
        entry.cronTask.start();
        logger.info(`Started scheduled task: ${id}`);
      }
    }
  }
}

export const taskScheduler = new TaskScheduler();

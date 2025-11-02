import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';
import { WorkflowRegistry, WorkflowDefinition } from './WorkflowRegistry';
import { TaskExecutor, TaskResult } from './TaskExecutor';

export enum WorkflowStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum TaskStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
}

export interface WorkflowInstance {
  id: string;
  workflowId: string;
  status: WorkflowStatus;
  currentTask: number;
  context: Record<string, any>;
  tasks: TaskInstance[];
  startTime: number;
  endTime?: number;
  error?: string;
  metadata: Record<string, any>;
}

export interface TaskInstance {
  id: string;
  taskId: string;
  status: TaskStatus;
  input: any;
  output?: any;
  error?: string;
  startTime?: number;
  endTime?: number;
  retries: number;
}

export class WorkflowEngine {
  private registry: WorkflowRegistry;
  private executor: TaskExecutor;
  private instances: Map<string, WorkflowInstance> = new Map();
  private running: boolean = false;
  private processingInterval: NodeJS.Timeout | null = null;

  constructor(registry: WorkflowRegistry, executor: TaskExecutor) {
    this.registry = registry;
    this.executor = executor;
  }

  public async startWorkflow(
    workflowId: string,
    initialContext: Record<string, any> = {},
    metadata: Record<string, any> = {}
  ): Promise<string> {
    const workflow = this.registry.getWorkflow(workflowId);
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const instance: WorkflowInstance = {
      id: uuidv4(),
      workflowId,
      status: WorkflowStatus.PENDING,
      currentTask: 0,
      context: initialContext,
      tasks: workflow.tasks.map(task => ({
        id: uuidv4(),
        taskId: task.id,
        status: TaskStatus.PENDING,
        input: null,
        retries: 0,
      })),
      startTime: Date.now(),
      metadata,
    };

    this.instances.set(instance.id, instance);
    logger.info(`Workflow ${workflowId} started with instance ID: ${instance.id}`);

    // Start execution
    this.executeWorkflow(instance.id);

    return instance.id;
  }

  private async executeWorkflow(instanceId: string): Promise<void> {
    const instance = this.instances.get(instanceId);
    if (!instance) return;

    const workflow = this.registry.getWorkflow(instance.workflowId);
    if (!workflow) return;

    instance.status = WorkflowStatus.RUNNING;

    try {
      while (instance.currentTask < workflow.tasks.length) {
        if (instance.status === WorkflowStatus.PAUSED) {
          logger.info(`Workflow ${instance.id} paused at task ${instance.currentTask}`);
          return;
        }

        if (instance.status === WorkflowStatus.CANCELLED) {
          logger.info(`Workflow ${instance.id} cancelled`);
          return;
        }

        const taskDef = workflow.tasks[instance.currentTask];
        const taskInstance = instance.tasks[instance.currentTask];

        // Check if task should be skipped based on condition
        if (taskDef.condition && !this.evaluateCondition(taskDef.condition, instance.context)) {
          taskInstance.status = TaskStatus.SKIPPED;
          logger.debug(`Task ${taskDef.id} skipped due to condition`);
          instance.currentTask++;
          continue;
        }

        // Execute task
        await this.executeTask(instance, taskDef, taskInstance);

        // Check if task failed and no retry
        if (taskInstance.status === TaskStatus.FAILED) {
          if (!taskDef.retryPolicy || taskInstance.retries >= taskDef.retryPolicy.maxRetries) {
            throw new Error(`Task ${taskDef.id} failed: ${taskInstance.error}`);
          }
        }

        // Move to next task if current task completed
        if (taskInstance.status === TaskStatus.COMPLETED) {
          instance.currentTask++;
        }
      }

      // All tasks completed
      instance.status = WorkflowStatus.COMPLETED;
      instance.endTime = Date.now();
      logger.info(`Workflow ${instance.id} completed successfully`);
    } catch (error: any) {
      logger.error(`Workflow ${instance.id} failed:`, error);
      instance.status = WorkflowStatus.FAILED;
      instance.error = error.message;
      instance.endTime = Date.now();
    }
  }

  private async executeTask(
    instance: WorkflowInstance,
    taskDef: any,
    taskInstance: TaskInstance
  ): Promise<void> {
    taskInstance.status = TaskStatus.RUNNING;
    taskInstance.startTime = Date.now();

    // Prepare task input from context
    taskInstance.input = this.prepareTaskInput(taskDef, instance.context);

    try {
      const result: TaskResult = await this.executor.executeTask(
        taskDef.type,
        taskInstance.input,
        taskDef.config
      );

      if (result.success) {
        taskInstance.status = TaskStatus.COMPLETED;
        taskInstance.output = result.output;
        taskInstance.endTime = Date.now();

        // Update context with task output
        if (taskDef.outputMapping) {
          Object.entries(taskDef.outputMapping).forEach(([key, path]) => {
            instance.context[key] = this.getValueByPath(result.output, path as string);
          });
        } else {
          instance.context[taskDef.id] = result.output;
        }

        logger.debug(`Task ${taskDef.id} completed successfully`);
      } else {
        throw new Error(result.error || 'Task execution failed');
      }
    } catch (error: any) {
      taskInstance.status = TaskStatus.FAILED;
      taskInstance.error = error.message;
      taskInstance.endTime = Date.now();
      taskInstance.retries++;

      logger.error(`Task ${taskDef.id} failed (attempt ${taskInstance.retries}):`, error);

      // Retry if policy allows
      if (taskDef.retryPolicy && taskInstance.retries < taskDef.retryPolicy.maxRetries) {
        const delay = taskDef.retryPolicy.exponentialBackoff
          ? taskDef.retryPolicy.delayMs * Math.pow(2, taskInstance.retries - 1)
          : taskDef.retryPolicy.delayMs;

        logger.info(`Retrying task ${taskDef.id} in ${delay}ms`);
        await new Promise(resolve => setTimeout(resolve, delay));

        // Reset status for retry
        taskInstance.status = TaskStatus.PENDING;
        await this.executeTask(instance, taskDef, taskInstance);
      }
    }
  }

  private prepareTaskInput(taskDef: any, context: Record<string, any>): any {
    if (!taskDef.inputMapping) {
      return context;
    }

    const input: Record<string, any> = {};
    Object.entries(taskDef.inputMapping).forEach(([key, path]) => {
      input[key] = this.getValueByPath(context, path as string);
    });

    return input;
  }

  private getValueByPath(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private evaluateCondition(condition: string, context: Record<string, any>): boolean {
    try {
      // Simple condition evaluation (in production, use a proper expression evaluator)
      const func = new Function('context', `with(context) { return ${condition}; }`);
      return func(context);
    } catch (error) {
      logger.error('Error evaluating condition:', error);
      return false;
    }
  }

  public async pauseWorkflow(instanceId: string): Promise<void> {
    const instance = this.instances.get(instanceId);
    if (!instance) {
      throw new Error(`Workflow instance ${instanceId} not found`);
    }

    if (instance.status !== WorkflowStatus.RUNNING) {
      throw new Error(`Cannot pause workflow in status ${instance.status}`);
    }

    instance.status = WorkflowStatus.PAUSED;
    logger.info(`Workflow ${instanceId} paused`);
  }

  public async resumeWorkflow(instanceId: string): Promise<void> {
    const instance = this.instances.get(instanceId);
    if (!instance) {
      throw new Error(`Workflow instance ${instanceId} not found`);
    }

    if (instance.status !== WorkflowStatus.PAUSED) {
      throw new Error(`Cannot resume workflow in status ${instance.status}`);
    }

    instance.status = WorkflowStatus.RUNNING;
    logger.info(`Workflow ${instanceId} resumed`);

    // Continue execution
    await this.executeWorkflow(instanceId);
  }

  public async cancelWorkflow(instanceId: string): Promise<void> {
    const instance = this.instances.get(instanceId);
    if (!instance) {
      throw new Error(`Workflow instance ${instanceId} not found`);
    }

    if (instance.status === WorkflowStatus.COMPLETED || instance.status === WorkflowStatus.FAILED) {
      throw new Error(`Cannot cancel workflow in status ${instance.status}`);
    }

    instance.status = WorkflowStatus.CANCELLED;
    instance.endTime = Date.now();
    logger.info(`Workflow ${instanceId} cancelled`);
  }

  public getWorkflowInstance(instanceId: string): WorkflowInstance | undefined {
    return this.instances.get(instanceId);
  }

  public getAllInstances(): WorkflowInstance[] {
    return Array.from(this.instances.values());
  }

  public getInstancesByStatus(status: WorkflowStatus): WorkflowInstance[] {
    return Array.from(this.instances.values()).filter(i => i.status === status);
  }

  public getInstancesByWorkflow(workflowId: string): WorkflowInstance[] {
    return Array.from(this.instances.values()).filter(i => i.workflowId === workflowId);
  }

  public start(): void {
    if (this.running) {
      logger.warn('Workflow engine already running');
      return;
    }

    this.running = true;
    
    // Monitor workflows
    this.processingInterval = setInterval(() => {
      this.monitorWorkflows();
    }, 10000);

    logger.info('Workflow engine started');
  }

  public stop(): void {
    if (!this.running) {
      logger.warn('Workflow engine not running');
      return;
    }

    this.running = false;
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }

    logger.info('Workflow engine stopped');
  }

  private monitorWorkflows(): void {
    const runningInstances = this.getInstancesByStatus(WorkflowStatus.RUNNING);
    logger.debug(`Monitoring ${runningInstances.length} running workflows`);
  }

  public getStats(): {
    totalInstances: number;
    instancesByStatus: Record<WorkflowStatus, number>;
    instancesByWorkflow: Record<string, number>;
    averageDuration: number;
  } {
    const instances = Array.from(this.instances.values());
    
    const instancesByStatus: Record<WorkflowStatus, number> = {
      [WorkflowStatus.PENDING]: 0,
      [WorkflowStatus.RUNNING]: 0,
      [WorkflowStatus.PAUSED]: 0,
      [WorkflowStatus.COMPLETED]: 0,
      [WorkflowStatus.FAILED]: 0,
      [WorkflowStatus.CANCELLED]: 0,
    };

    const instancesByWorkflow: Record<string, number> = {};

    let totalDuration = 0;
    let completedCount = 0;

    instances.forEach(instance => {
      instancesByStatus[instance.status]++;
      instancesByWorkflow[instance.workflowId] = (instancesByWorkflow[instance.workflowId] || 0) + 1;

      if (instance.endTime) {
        totalDuration += instance.endTime - instance.startTime;
        completedCount++;
      }
    });

    return {
      totalInstances: instances.length,
      instancesByStatus,
      instancesByWorkflow,
      averageDuration: completedCount > 0 ? totalDuration / completedCount : 0,
    };
  }

  public clearCompletedInstances(): void {
    const toDelete: string[] = [];
    
    this.instances.forEach((instance, id) => {
      if (instance.status === WorkflowStatus.COMPLETED || instance.status === WorkflowStatus.CANCELLED) {
        toDelete.push(id);
      }
    });

    toDelete.forEach(id => this.instances.delete(id));
    logger.info(`Cleared ${toDelete.length} completed workflow instances`);
  }
}

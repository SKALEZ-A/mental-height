import { EventBus, Event, createEvent } from './EventBus';
import { EventStore } from './EventStore';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

export enum SagaStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  COMPENSATING = 'COMPENSATING',
  COMPENSATED = 'COMPENSATED',
}

export interface SagaStep {
  name: string;
  action: (data: any) => Promise<any>;
  compensation: (data: any) => Promise<void>;
  retryPolicy?: {
    maxRetries: number;
    backoffMs: number;
  };
}

export interface SagaDefinition {
  name: string;
  steps: SagaStep[];
  timeout?: number;
}

export interface SagaInstance {
  id: string;
  sagaName: string;
  status: SagaStatus;
  currentStep: number;
  data: any;
  completedSteps: string[];
  failedStep?: string;
  error?: string;
  startTime: number;
  endTime?: number;
  compensationData: Map<string, any>;
}

export class SagaOrchestrator {
  private eventBus: EventBus;
  private eventStore: EventStore;
  private sagas: Map<string, SagaDefinition> = new Map();
  private instances: Map<string, SagaInstance> = new Map();
  private running: boolean = false;
  private processingInterval: NodeJS.Timeout | null = null;

  constructor(eventBus: EventBus, eventStore: EventStore) {
    this.eventBus = eventBus;
    this.eventStore = eventStore;
  }

  public registerSaga(saga: SagaDefinition): void {
    this.sagas.set(saga.name, saga);
    logger.info(`Saga registered: ${saga.name} with ${saga.steps.length} steps`);
  }

  public async startSaga(sagaName: string, initialData: any): Promise<string> {
    const saga = this.sagas.get(sagaName);
    if (!saga) {
      throw new Error(`Saga ${sagaName} not found`);
    }

    const instance: SagaInstance = {
      id: uuidv4(),
      sagaName,
      status: SagaStatus.PENDING,
      currentStep: 0,
      data: initialData,
      completedSteps: [],
      startTime: Date.now(),
      compensationData: new Map(),
    };

    this.instances.set(instance.id, instance);

    // Publish saga started event
    await this.eventBus.publish(
      createEvent(
        'SagaStarted',
        instance.id,
        'Saga',
        { sagaName, initialData },
        { correlationId: instance.id }
      )
    );

    // Start execution
    this.executeSaga(instance.id);

    logger.info(`Saga ${sagaName} started with ID: ${instance.id}`);
    return instance.id;
  }

  private async executeSaga(instanceId: string): Promise<void> {
    const instance = this.instances.get(instanceId);
    if (!instance) return;

    const saga = this.sagas.get(instance.sagaName);
    if (!saga) return;

    instance.status = SagaStatus.RUNNING;

    try {
      while (instance.currentStep < saga.steps.length) {
        const step = saga.steps[instance.currentStep];
        
        // Check timeout
        if (saga.timeout && Date.now() - instance.startTime > saga.timeout) {
          throw new Error(`Saga timeout after ${saga.timeout}ms`);
        }

        await this.executeStep(instance, step);
        instance.completedSteps.push(step.name);
        instance.currentStep++;

        // Publish step completed event
        await this.eventBus.publish(
          createEvent(
            'SagaStepCompleted',
            instance.id,
            'Saga',
            { sagaName: instance.sagaName, step: step.name, currentStep: instance.currentStep },
            { correlationId: instance.id }
          )
        );
      }

      // Saga completed successfully
      instance.status = SagaStatus.COMPLETED;
      instance.endTime = Date.now();

      await this.eventBus.publish(
        createEvent(
          'SagaCompleted',
          instance.id,
          'Saga',
          { sagaName: instance.sagaName, duration: instance.endTime - instance.startTime },
          { correlationId: instance.id }
        )
      );

      logger.info(`Saga ${instance.sagaName} completed successfully`);
    } catch (error: any) {
      logger.error(`Saga ${instance.sagaName} failed:`, error);
      instance.status = SagaStatus.FAILED;
      instance.error = error.message;
      instance.failedStep = saga.steps[instance.currentStep]?.name;

      await this.eventBus.publish(
        createEvent(
          'SagaFailed',
          instance.id,
          'Saga',
          { sagaName: instance.sagaName, error: error.message, failedStep: instance.failedStep },
          { correlationId: instance.id }
        )
      );

      // Start compensation
      await this.compensateSaga(instance);
    }
  }

  private async executeStep(instance: SagaInstance, step: SagaStep): Promise<void> {
    const maxRetries = step.retryPolicy?.maxRetries || 3;
    const backoffMs = step.retryPolicy?.backoffMs || 1000;
    let retries = 0;

    while (retries <= maxRetries) {
      try {
        logger.debug(`Executing step ${step.name} for saga ${instance.sagaName}`);
        const result = await step.action(instance.data);
        
        // Store compensation data
        instance.compensationData.set(step.name, result);
        
        // Update instance data with result
        instance.data = { ...instance.data, [step.name]: result };
        
        return; // Success
      } catch (error: any) {
        retries++;
        logger.error(`Step ${step.name} failed (attempt ${retries}/${maxRetries}):`, error);

        if (retries > maxRetries) {
          throw error;
        }

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, backoffMs * retries));
      }
    }
  }

  private async compensateSaga(instance: SagaInstance): Promise<void> {
    const saga = this.sagas.get(instance.sagaName);
    if (!saga) return;

    instance.status = SagaStatus.COMPENSATING;

    await this.eventBus.publish(
      createEvent(
        'SagaCompensationStarted',
        instance.id,
        'Saga',
        { sagaName: instance.sagaName, completedSteps: instance.completedSteps },
        { correlationId: instance.id }
      )
    );

    logger.info(`Starting compensation for saga ${instance.sagaName}`);

    // Compensate in reverse order
    for (let i = instance.completedSteps.length - 1; i >= 0; i--) {
      const stepName = instance.completedSteps[i];
      const step = saga.steps.find(s => s.name === stepName);
      
      if (step) {
        try {
          const compensationData = instance.compensationData.get(stepName);
          await step.compensation(compensationData);
          
          logger.debug(`Compensated step ${stepName}`);
          
          await this.eventBus.publish(
            createEvent(
              'SagaStepCompensated',
              instance.id,
              'Saga',
              { sagaName: instance.sagaName, step: stepName },
              { correlationId: instance.id }
            )
          );
        } catch (error: any) {
          logger.error(`Failed to compensate step ${stepName}:`, error);
          // Continue with other compensations
        }
      }
    }

    instance.status = SagaStatus.COMPENSATED;
    instance.endTime = Date.now();

    await this.eventBus.publish(
      createEvent(
        'SagaCompensated',
        instance.id,
        'Saga',
        { sagaName: instance.sagaName, duration: instance.endTime - instance.startTime },
        { correlationId: instance.id }
      )
    );

    logger.info(`Saga ${instance.sagaName} compensated`);
  }

  public async retrySaga(instanceId: string): Promise<void> {
    const instance = this.instances.get(instanceId);
    if (!instance) {
      throw new Error(`Saga instance ${instanceId} not found`);
    }

    if (instance.status !== SagaStatus.FAILED && instance.status !== SagaStatus.COMPENSATED) {
      throw new Error(`Cannot retry saga in status ${instance.status}`);
    }

    // Reset instance
    instance.status = SagaStatus.PENDING;
    instance.currentStep = 0;
    instance.completedSteps = [];
    instance.failedStep = undefined;
    instance.error = undefined;
    instance.startTime = Date.now();
    instance.endTime = undefined;
    instance.compensationData.clear();

    await this.eventBus.publish(
      createEvent(
        'SagaRetried',
        instance.id,
        'Saga',
        { sagaName: instance.sagaName },
        { correlationId: instance.id }
      )
    );

    // Restart execution
    await this.executeSaga(instanceId);
  }

  public getSagaInstance(instanceId: string): SagaInstance | undefined {
    return this.instances.get(instanceId);
  }

  public getAllInstances(): SagaInstance[] {
    return Array.from(this.instances.values());
  }

  public getInstancesByStatus(status: SagaStatus): SagaInstance[] {
    return Array.from(this.instances.values()).filter(i => i.status === status);
  }

  public getInstancesBySaga(sagaName: string): SagaInstance[] {
    return Array.from(this.instances.values()).filter(i => i.sagaName === sagaName);
  }

  public start(): void {
    if (this.running) {
      logger.warn('Saga orchestrator already running');
      return;
    }

    this.running = true;
    
    // Monitor long-running sagas
    this.processingInterval = setInterval(() => {
      this.monitorSagas();
    }, 10000); // Check every 10 seconds

    logger.info('Saga orchestrator started');
  }

  public stop(): void {
    if (!this.running) {
      logger.warn('Saga orchestrator not running');
      return;
    }

    this.running = false;
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }

    logger.info('Saga orchestrator stopped');
  }

  private monitorSagas(): void {
    const now = Date.now();
    const runningInstances = this.getInstancesByStatus(SagaStatus.RUNNING);

    runningInstances.forEach(instance => {
      const saga = this.sagas.get(instance.sagaName);
      if (saga?.timeout) {
        const elapsed = now - instance.startTime;
        if (elapsed > saga.timeout) {
          logger.warn(`Saga ${instance.id} exceeded timeout of ${saga.timeout}ms`);
          // Timeout will be handled in executeSaga
        }
      }
    });
  }

  public getStats(): {
    totalSagas: number;
    totalInstances: number;
    instancesByStatus: Record<SagaStatus, number>;
    instancesBySaga: Record<string, number>;
    averageDuration: number;
  } {
    const instances = Array.from(this.instances.values());
    
    const instancesByStatus: Record<SagaStatus, number> = {
      [SagaStatus.PENDING]: 0,
      [SagaStatus.RUNNING]: 0,
      [SagaStatus.COMPLETED]: 0,
      [SagaStatus.FAILED]: 0,
      [SagaStatus.COMPENSATING]: 0,
      [SagaStatus.COMPENSATED]: 0,
    };

    const instancesBySaga: Record<string, number> = {};

    let totalDuration = 0;
    let completedCount = 0;

    instances.forEach(instance => {
      instancesByStatus[instance.status]++;
      instancesBySaga[instance.sagaName] = (instancesBySaga[instance.sagaName] || 0) + 1;

      if (instance.endTime) {
        totalDuration += instance.endTime - instance.startTime;
        completedCount++;
      }
    });

    return {
      totalSagas: this.sagas.size,
      totalInstances: instances.length,
      instancesByStatus,
      instancesBySaga,
      averageDuration: completedCount > 0 ? totalDuration / completedCount : 0,
    };
  }

  public clearCompletedInstances(): void {
    const toDelete: string[] = [];
    
    this.instances.forEach((instance, id) => {
      if (instance.status === SagaStatus.COMPLETED || instance.status === SagaStatus.COMPENSATED) {
        toDelete.push(id);
      }
    });

    toDelete.forEach(id => this.instances.delete(id));
    logger.info(`Cleared ${toDelete.length} completed saga instances`);
  }
}

import { logger } from '../utils/logger';

export interface TaskDefinition {
  id: string;
  type: string;
  name: string;
  description?: string;
  config?: Record<string, any>;
  inputMapping?: Record<string, string>;
  outputMapping?: Record<string, string>;
  condition?: string;
  retryPolicy?: {
    maxRetries: number;
    delayMs: number;
    exponentialBackoff: boolean;
  };
  timeout?: number;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description?: string;
  version: string;
  tasks: TaskDefinition[];
  variables?: Record<string, any>;
  timeout?: number;
  metadata?: Record<string, any>;
}

export class WorkflowRegistry {
  private workflows: Map<string, WorkflowDefinition> = new Map();
  private versions: Map<string, Map<string, WorkflowDefinition>> = new Map();

  public registerWorkflow(workflow: WorkflowDefinition): void {
    // Validate workflow
    this.validateWorkflow(workflow);

    // Store workflow
    this.workflows.set(workflow.id, workflow);

    // Store version
    if (!this.versions.has(workflow.id)) {
      this.versions.set(workflow.id, new Map());
    }
    this.versions.get(workflow.id)!.set(workflow.version, workflow);

    logger.info(`Workflow registered: ${workflow.id} v${workflow.version}`);
  }

  private validateWorkflow(workflow: WorkflowDefinition): void {
    if (!workflow.id) {
      throw new Error('Workflow ID is required');
    }

    if (!workflow.name) {
      throw new Error('Workflow name is required');
    }

    if (!workflow.version) {
      throw new Error('Workflow version is required');
    }

    if (!workflow.tasks || workflow.tasks.length === 0) {
      throw new Error('Workflow must have at least one task');
    }

    // Validate tasks
    const taskIds = new Set<string>();
    workflow.tasks.forEach((task, index) => {
      if (!task.id) {
        throw new Error(`Task at index ${index} must have an ID`);
      }

      if (taskIds.has(task.id)) {
        throw new Error(`Duplicate task ID: ${task.id}`);
      }

      taskIds.add(task.id);

      if (!task.type) {
        throw new Error(`Task ${task.id} must have a type`);
      }

      if (!task.name) {
        throw new Error(`Task ${task.id} must have a name`);
      }
    });
  }

  public getWorkflow(workflowId: string, version?: string): WorkflowDefinition | undefined {
    if (version) {
      return this.versions.get(workflowId)?.get(version);
    }
    return this.workflows.get(workflowId);
  }

  public getAllWorkflows(): WorkflowDefinition[] {
    return Array.from(this.workflows.values());
  }

  public getWorkflowVersions(workflowId: string): WorkflowDefinition[] {
    const versions = this.versions.get(workflowId);
    return versions ? Array.from(versions.values()) : [];
  }

  public deleteWorkflow(workflowId: string, version?: string): void {
    if (version) {
      this.versions.get(workflowId)?.delete(version);
      logger.info(`Workflow ${workflowId} v${version} deleted`);
    } else {
      this.workflows.delete(workflowId);
      this.versions.delete(workflowId);
      logger.info(`Workflow ${workflowId} and all versions deleted`);
    }
  }

  public updateWorkflow(workflow: WorkflowDefinition): void {
    this.validateWorkflow(workflow);
    this.workflows.set(workflow.id, workflow);
    this.versions.get(workflow.id)?.set(workflow.version, workflow);
    logger.info(`Workflow ${workflow.id} v${workflow.version} updated`);
  }

  public getStats(): {
    totalWorkflows: number;
    totalVersions: number;
    workflowsWithMultipleVersions: number;
  } {
    let totalVersions = 0;
    let workflowsWithMultipleVersions = 0;

    this.versions.forEach(versions => {
      totalVersions += versions.size;
      if (versions.size > 1) {
        workflowsWithMultipleVersions++;
      }
    });

    return {
      totalWorkflows: this.workflows.size,
      totalVersions,
      workflowsWithMultipleVersions,
    };
  }
}

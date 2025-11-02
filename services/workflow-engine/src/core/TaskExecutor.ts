import { logger } from '../utils/logger';

export interface TaskResult {
  success: boolean;
  output?: any;
  error?: string;
}

export type TaskHandler = (input: any, config?: Record<string, any>) => Promise<TaskResult>;

export class TaskExecutor {
  private handlers: Map<string, TaskHandler> = new Map();

  public registerHandler(taskType: string, handler: TaskHandler): void {
    this.handlers.set(taskType, handler);
    logger.info(`Task handler registered: ${taskType}`);
  }

  public async executeTask(
    taskType: string,
    input: any,
    config?: Record<string, any>
  ): Promise<TaskResult> {
    const handler = this.handlers.get(taskType);
    
    if (!handler) {
      return {
        success: false,
        error: `No handler registered for task type: ${taskType}`,
      };
    }

    try {
      logger.debug(`Executing task of type: ${taskType}`);
      const result = await handler(input, config);
      return result;
    } catch (error: any) {
      logger.error(`Task execution error for type ${taskType}:`, error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  public hasHandler(taskType: string): boolean {
    return this.handlers.has(taskType);
  }

  public getRegisteredTypes(): string[] {
    return Array.from(this.handlers.keys());
  }

  public unregisterHandler(taskType: string): void {
    this.handlers.delete(taskType);
    logger.info(`Task handler unregistered: ${taskType}`);
  }
}

// Built-in task handlers
export const builtInHandlers = {
  http: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    try {
      const { url, method = 'GET', headers = {}, body } = input;
      
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await response.json();

      return {
        success: response.ok,
        output: {
          status: response.status,
          data,
        },
        error: response.ok ? undefined : `HTTP ${response.status}`,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  },

  delay: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    const { duration = 1000 } = input;
    await new Promise(resolve => setTimeout(resolve, duration));
    return {
      success: true,
      output: { delayed: duration },
    };
  },

  transform: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    try {
      const { data, transformation } = input;
      
      // Simple transformation using function
      const func = new Function('data', `return ${transformation}`);
      const result = func(data);

      return {
        success: true,
        output: result,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  },

  condition: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    try {
      const { condition, trueValue, falseValue } = input;
      
      const func = new Function('input', `with(input) { return ${condition}; }`);
      const result = func(input);

      return {
        success: true,
        output: result ? trueValue : falseValue,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  },

  parallel: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    try {
      const { tasks } = input;
      
      const results = await Promise.all(
        tasks.map((task: any) => 
          Promise.resolve(task).catch((error: any) => ({ error: error.message }))
        )
      );

      return {
        success: true,
        output: results,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  },

  aggregate: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    try {
      const { data, operation = 'sum' } = input;
      
      if (!Array.isArray(data)) {
        throw new Error('Data must be an array');
      }

      let result;
      switch (operation) {
        case 'sum':
          result = data.reduce((acc, val) => acc + val, 0);
          break;
        case 'avg':
          result = data.reduce((acc, val) => acc + val, 0) / data.length;
          break;
        case 'min':
          result = Math.min(...data);
          break;
        case 'max':
          result = Math.max(...data);
          break;
        case 'count':
          result = data.length;
          break;
        default:
          throw new Error(`Unknown operation: ${operation}`);
      }

      return {
        success: true,
        output: result,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  },

  filter: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    try {
      const { data, condition } = input;
      
      if (!Array.isArray(data)) {
        throw new Error('Data must be an array');
      }

      const func = new Function('item', `return ${condition}`);
      const filtered = data.filter(func);

      return {
        success: true,
        output: filtered,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  },

  map: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    try {
      const { data, transformation } = input;
      
      if (!Array.isArray(data)) {
        throw new Error('Data must be an array');
      }

      const func = new Function('item', `return ${transformation}`);
      const mapped = data.map(func);

      return {
        success: true,
        output: mapped,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  },

  log: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    logger.info('Workflow log:', input);
    return {
      success: true,
      output: input,
    };
  },

  email: async (input: any, config?: Record<string, any>): Promise<TaskResult> => {
    try {
      const { to, subject, body } = input;
      
      // Simulate email sending
      logger.info(`Sending email to ${to}: ${subject}`);
      
      return {
        success: true,
        output: {
          sent: true,
          to,
          subject,
          timestamp: Date.now(),
        },
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
      };
    }
  },
};

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

export class AuditLogger {
  private logs: AuditLog[] = [];
  private maxLogs: number = 10000;

  log(entry: Omit<AuditLog, 'id' | 'timestamp'>): void {
    const auditLog: AuditLog = {
      ...entry,
      id: this.generateId(),
      timestamp: new Date(),
    };

    this.logs.push(auditLog);

    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  getLogs(filters?: {
    userId?: string;
    action?: string;
    resource?: string;
    startDate?: Date;
    endDate?: Date;
  }): AuditLog[] {
    let filtered = this.logs;

    if (filters?.userId) {
      filtered = filtered.filter(log => log.userId === filters.userId);
    }

    if (filters?.action) {
      filtered = filtered.filter(log => log.action === filters.action);
    }

    if (filters?.resource) {
      filtered = filtered.filter(log => log.resource === filters.resource);
    }

    if (filters?.startDate) {
      filtered = filtered.filter(log => log.timestamp >= filters.startDate!);
    }

    if (filters?.endDate) {
      filtered = filtered.filter(log => log.timestamp <= filters.endDate!);
    }

    return filtered;
  }

  getUserActivity(userId: string, limit?: number): AuditLog[] {
    const logs = this.logs.filter(log => log.userId === userId);
    return limit ? logs.slice(-limit) : logs;
  }

  getResourceHistory(resource: string, resourceId: string): AuditLog[] {
    return this.logs.filter(
      log => log.resource === resource && log.resourceId === resourceId
    );
  }

  clearLogs(): void {
    this.logs = [];
  }
}

export const auditLogger = new AuditLogger();

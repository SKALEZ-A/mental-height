import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { logger } from './logger';

const execAsync = promisify(exec);

export interface BackupOptions {
  outputDir: string;
  filename?: string;
  compress?: boolean;
}

export class BackupService {
  private backupDir: string;

  constructor(backupDir: string = 'backups') {
    this.backupDir = backupDir;
    this.ensureBackupDirExists();
  }

  private ensureBackupDirExists(): void {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
  }

  async createDatabaseBackup(options: BackupOptions): Promise<string> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = options.filename || `backup-${timestamp}.sql`;
      const outputPath = path.join(options.outputDir || this.backupDir, filename);

      const dbUrl = process.env.DATABASE_URL;
      if (!dbUrl) {
        throw new Error('DATABASE_URL not configured');
      }

      const command = `pg_dump ${dbUrl} > ${outputPath}`;
      await execAsync(command);

      if (options.compress) {
        await this.compressFile(outputPath);
        fs.unlinkSync(outputPath);
        return `${outputPath}.gz`;
      }

      logger.info(`Database backup created: ${outputPath}`);
      return outputPath;
    } catch (error) {
      logger.error(`Backup failed: ${error}`);
      throw error;
    }
  }

  async restoreDatabase(backupPath: string): Promise<void> {
    try {
      const dbUrl = process.env.DATABASE_URL;
      if (!dbUrl) {
        throw new Error('DATABASE_URL not configured');
      }

      let filePath = backupPath;
      if (backupPath.endsWith('.gz')) {
        filePath = await this.decompressFile(backupPath);
      }

      const command = `psql ${dbUrl} < ${filePath}`;
      await execAsync(command);

      if (backupPath.endsWith('.gz')) {
        fs.unlinkSync(filePath);
      }

      logger.info(`Database restored from: ${backupPath}`);
    } catch (error) {
      logger.error(`Restore failed: ${error}`);
      throw error;
    }
  }

  private async compressFile(filePath: string): Promise<string> {
    const command = `gzip ${filePath}`;
    await execAsync(command);
    return `${filePath}.gz`;
  }

  private async decompressFile(filePath: string): Promise<string> {
    const outputPath = filePath.replace('.gz', '');
    const command = `gunzip -c ${filePath} > ${outputPath}`;
    await execAsync(command);
    return outputPath;
  }

  listBackups(): string[] {
    const files = fs.readdirSync(this.backupDir);
    return files.filter(file => file.endsWith('.sql') || file.endsWith('.sql.gz'));
  }

  deleteBackup(filename: string): void {
    const filePath = path.join(this.backupDir, filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      logger.info(`Backup deleted: ${filename}`);
    }
  }

  async cleanOldBackups(daysToKeep: number = 7): Promise<void> {
    const files = this.listBackups();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    for (const file of files) {
      const filePath = path.join(this.backupDir, file);
      const stats = fs.statSync(filePath);

      if (stats.mtime < cutoffDate) {
        this.deleteBackup(file);
      }
    }
  }
}

export const backupService = new BackupService();

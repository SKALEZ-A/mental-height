import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';

export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  HTTP = 'http',
  VERBOSE = 'verbose',
  DEBUG = 'debug',
  SILLY = 'silly',
}

export interface LoggerConfig {
  level?: LogLevel;
  service?: string;
  enableConsole?: boolean;
  enableFile?: boolean;
  enableRotation?: boolean;
  maxFiles?: string;
  maxSize?: string;
  dirname?: string;
}

const defaultConfig: LoggerConfig = {
  level: LogLevel.INFO,
  service: 'app',
  enableConsole: true,
  enableFile: true,
  enableRotation: true,
  maxFiles: '14d',
  maxSize: '20m',
  dirname: 'logs',
};

const customLevels = {
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    verbose: 4,
    debug: 5,
    silly: 6,
  },
  colors: {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    verbose: 'cyan',
    debug: 'blue',
    silly: 'grey',
  },
};

winston.addColors(customLevels.colors);

const createFormat = () => {
  return winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json(),
    winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
      let log = `${timestamp} [${service}] ${level}: ${message}`;
      if (Object.keys(meta).length > 0) {
        log += ` ${JSON.stringify(meta)}`;
      }
      return log;
    })
  );
};

const createConsoleFormat = () => {
  return winston.format.combine(
    winston.format.colorize({ all: true }),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
      let log = `${timestamp} [${service}] ${level}: ${message}`;
      if (Object.keys(meta).length > 0) {
        log += `\n${JSON.stringify(meta, null, 2)}`;
      }
      return log;
    })
  );
};

export class Logger {
  private logger: winston.Logger;
  private config: LoggerConfig;

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
    this.logger = this.createLogger();
  }

  private createLogger(): winston.Logger {
    const transports: winston.transport[] = [];

    if (this.config.enableConsole) {
      transports.push(
        new winston.transports.Console({
          format: createConsoleFormat(),
        })
      );
    }

    if (this.config.enableFile) {
      if (this.config.enableRotation) {
        transports.push(
          new DailyRotateFile({
            filename: `${this.config.dirname}/%DATE%-error.log`,
            datePattern: 'YYYY-MM-DD',
            level: 'error',
            maxFiles: this.config.maxFiles,
            maxSize: this.config.maxSize,
            format: createFormat(),
          })
        );

        transports.push(
          new DailyRotateFile({
            filename: `${this.config.dirname}/%DATE%-combined.log`,
            datePattern: 'YYYY-MM-DD',
            maxFiles: this.config.maxFiles,
            maxSize: this.config.maxSize,
            format: createFormat(),
          })
        );
      } else {
        transports.push(
          new winston.transports.File({
            filename: `${this.config.dirname}/error.log`,
            level: 'error',
            format: createFormat(),
          })
        );

        transports.push(
          new winston.transports.File({
            filename: `${this.config.dirname}/combined.log`,
            format: createFormat(),
          })
        );
      }
    }

    return winston.createLogger({
      level: this.config.level,
      levels: customLevels.levels,
      defaultMeta: { service: this.config.service },
      transports,
      exceptionHandlers: [
        new winston.transports.File({ filename: `${this.config.dirname}/exceptions.log` }),
      ],
      rejectionHandlers: [
        new winston.transports.File({ filename: `${this.config.dirname}/rejections.log` }),
      ],
    });
  }

  error(message: string, meta?: any): void {
    this.logger.error(message, meta);
  }

  warn(message: string, meta?: any): void {
    this.logger.warn(message, meta);
  }

  info(message: string, meta?: any): void {
    this.logger.info(message, meta);
  }

  http(message: string, meta?: any): void {
    this.logger.http(message, meta);
  }

  verbose(message: string, meta?: any): void {
    this.logger.verbose(message, meta);
  }

  debug(message: string, meta?: any): void {
    this.logger.debug(message, meta);
  }

  silly(message: string, meta?: any): void {
    this.logger.silly(message, meta);
  }

  log(level: LogLevel, message: string, meta?: any): void {
    this.logger.log(level, message, meta);
  }

  child(meta: any): Logger {
    const childLogger = new Logger(this.config);
    childLogger.logger = this.logger.child(meta);
    return childLogger;
  }

  setLevel(level: LogLevel): void {
    this.logger.level = level;
  }

  getLevel(): string {
    return this.logger.level;
  }

  profile(id: string): void {
    this.logger.profile(id);
  }

  startTimer(): winston.Profiler {
    return this.logger.startTimer();
  }
}

export const createLogger = (config?: Partial<LoggerConfig>): Logger => {
  return new Logger(config);
};

export const logger = createLogger();

export default logger;

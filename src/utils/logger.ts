/**
 * 日志工具
 */

import fs from 'fs';
import path from 'path';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  data?: Record<string, unknown>;
}

/**
 * 日志级别优先级
 */
const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/**
 * 日志工具类
 */
export class Logger {
  private level: LogLevel;
  private enableColors: boolean;
  private useStdioMode: boolean;
  private logFilePath?: string;

  constructor(level: LogLevel = 'info', enableColors = true, useStdioMode = false) {
    this.level = level;
    this.enableColors = enableColors && process.stdout.isTTY;
    this.useStdioMode = useStdioMode;
    
    // 在 stdio 模式下,创建日志文件
    if (this.useStdioMode) {
      this.logFilePath = path.join(process.cwd(), 'mcp-server.log');
    }
  }

  /**
   * 设置日志级别
   */
  setLevel(level: LogLevel): void {
    this.level = level;
  }

  /**
   * 获取当前日志级别
   */
  getLevel(): LogLevel {
    return this.level;
  }

  /**
   * 判断是否应该输出指定级别的日志
   */
  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[this.level];
  }

  /**
   * 格式化日志消息
   */
  private formatMessage(entry: LogEntry): string {
    const { level, message, timestamp, data } = entry;
    
    const prefix = this.enableColors ? this.getColoredPrefix(level) : `[${level.toUpperCase()}]`;
    const dataStr = data ? ` ${JSON.stringify(data)}` : '';
    
    return `${timestamp} ${prefix} ${message}${dataStr}`;
  }

  /**
   * 获取带颜色的日志级别前缀
   */
  private getColoredPrefix(level: LogLevel): string {
    const colors: Record<LogLevel, string> = {
      debug: '\x1b[36m[DEBUG]\x1b[0m', // 青色
      info: '\x1b[32m[INFO]\x1b[0m',   // 绿色
      warn: '\x1b[33m[WARN]\x1b[0m',   // 黄色
      error: '\x1b[31m[ERROR]\x1b[0m', // 红色
    };
    return colors[level];
  }

  /**
   * 创建日志条目
   */
  private createLogEntry(
    level: LogLevel,
    message: string,
    data?: Record<string, unknown>
  ): LogEntry {
    return {
      level,
      message,
      timestamp: new Date().toISOString(),
      data,
    };
  }

  /**
   * 输出日志
   */
  private log(entry: LogEntry): void {
    if (!this.shouldLog(entry.level)) {
      return;
    }

    const formatted = this.formatMessage(entry);
    
    // 在 stdio 模式下,输出到文件而不是控制台
    if (this.useStdioMode && this.logFilePath) {
      try {
        fs.appendFileSync(this.logFilePath, `${formatted}\n`);
      } catch {
        // 忽略日志写入错误
      }
    } else {
      // 非 stdio 模式,正常输出到控制台
      if (entry.level === 'error') {
        console.error(formatted);
      } else {
        // eslint-disable-next-line no-console
        console.log(formatted);
      }
    }
  }

  /**
   * Debug 级别日志
   */
  debug(message: string, data?: Record<string, unknown>): void {
    this.log(this.createLogEntry('debug', message, data));
  }

  /**
   * Info 级别日志
   */
  info(message: string, data?: Record<string, unknown>): void {
    this.log(this.createLogEntry('info', message, data));
  }

  /**
   * Warn 级别日志
   */
  warn(message: string, data?: Record<string, unknown>): void {
    this.log(this.createLogEntry('warn', message, data));
  }

  /**
   * Error 级别日志
   */
  error(message: string, data?: Record<string, unknown>): void {
    this.log(this.createLogEntry('error', message, data));
  }

  /**
   * 记录错误对象
   */
  logError(error: Error, context?: Record<string, unknown>): void {
    this.error(error.message, {
      ...context,
      name: error.name,
      stack: error.stack,
    });
  }
}

/**
 * 默认日志实例
 */
export const logger = new Logger(
  (process.env.MCP_LOG_LEVEL as LogLevel) || 'info',
  true,
  process.env.MCP_TRANSPORT === 'stdio'
);

/**
 * 创建自定义日志实例
 */
export function createLogger(level: LogLevel = 'info'): Logger {
  return new Logger(level);
}

/**
 * 环境变量管理类
 * 
 * 使用方式:
 * 1. 在代码中导入: import { env } from '@/config/env';
 * 2. 获取环境变量: env.get('MCP_PORT')
 * 3. 获取所有配置: env.getAll()
 * 4. 验证必需的环境变量: env.validate()
 * 
 * 添加新环境变量的步骤:
 * 1. 在 .env.example 文件中添加环境变量说明
 * 2. 在 EnvSchema 接口中添加类型定义
 * 3. 在 envSchema 对象中添加验证规则
 * 4. 在 defaultValues 对象中添加默认值(可选)
 */

import 'dotenv/config';
import { logger } from '../utils/logger.js';

/**
 * 环境变量类型定义
 */
export interface EnvSchema {
  // MCP 服务配置
  MCP_TRANSPORT: 'stdio' | 'sse' | 'http';
  MCP_PORT: number;
  MCP_SESSION_TIMEOUT: number;
  MCP_LOG_LEVEL: 'debug' | 'info' | 'warn' | 'error';
  MCP_TOOLS_DIR: string;
  
  // API 工具配置
  MCP_API_TOOLS_CONFIG: string;
  
  // JSON 配置映射（支持多个，逗号分隔）
  MCP_JSON_CONFIG: string;
  
  // 金蝶云星空配置
  KINGDEE_DOMAIN: string;
  KINGDEE_ACCT_ID: string;
  KINGDEE_USERNAME: string;
  KINGDEE_APP_ID: string;
  KINGDEE_SECRET: string;
  KINGDEE_LCID: string;
  KINGDEE_ALGORITHM: string;
  
  // Node 环境
  NODE_ENV?: 'development' | 'production' | 'test';
}

/**
 * 验证规则类型
 */
interface ValidationRule {
  required: boolean;
  validate?: (value: string) => boolean;
  errorMessage?: string;
}

/**
 * 环境变量验证规则
 */
const envSchema: Record<keyof EnvSchema, ValidationRule> = {
  MCP_TRANSPORT: {
    required: false,
    validate: (value: string) => ['stdio', 'sse', 'http'].includes(value),
    errorMessage: 'MCP_TRANSPORT must be one of: stdio, sse, http',
  },
  MCP_PORT: {
    required: false,
    validate: (value: string) => {
      const port = parseInt(value, 10);
      return !isNaN(port) && port > 0 && port <= 65535;
    },
    errorMessage: 'MCP_PORT must be a valid port number (1-65535)',
  },
  MCP_SESSION_TIMEOUT: {
    required: false,
    validate: (value: string) => {
      const timeout = parseInt(value, 10);
      return !isNaN(timeout) && timeout > 0;
    },
    errorMessage: 'MCP_SESSION_TIMEOUT must be a positive number',
  },
  MCP_LOG_LEVEL: {
    required: false,
    validate: (value: string) => ['debug', 'info', 'warn', 'error'].includes(value),
    errorMessage: 'MCP_LOG_LEVEL must be one of: debug, info, warn, error',
  },
  MCP_TOOLS_DIR: {
    required: false,
  },
  MCP_API_TOOLS_CONFIG: {
    required: false,
  },
  MCP_JSON_CONFIG: {
    required: false,
  },
  KINGDEE_DOMAIN: {
    required: false,
  },
  KINGDEE_ACCT_ID: {
    required: false,
  },
  KINGDEE_USERNAME: {
    required: false,
  },
  KINGDEE_APP_ID: {
    required: false,
  },
  KINGDEE_SECRET: {
    required: false,
  },
  KINGDEE_LCID: {
    required: false,
  },
  KINGDEE_ALGORITHM: {
    required: false,
  },
  NODE_ENV: {
    required: false,
    validate: (value: string) => ['development', 'production', 'test'].includes(value),
    errorMessage: 'NODE_ENV must be one of: development, production, test',
  },
};

/**
 * 环境变量默认值
 */
const defaultValues: Partial<EnvSchema> = {
  MCP_TRANSPORT: 'http',
  MCP_PORT: 3000,
  MCP_SESSION_TIMEOUT: 3600000,
  MCP_LOG_LEVEL: 'info',
  MCP_TOOLS_DIR: './tools',
  NODE_ENV: 'development',
};

/**
 * 环境变量管理类
 */
class EnvManager {
  private env: Partial<EnvSchema> = {};
  private initialized = false;

  constructor() {
    this.load();
  }

  /**
   * 加载环境变量
   */
  private load(): void {
    // 加载所有环境变量
    for (const key in envSchema) {
      const envKey = key as keyof EnvSchema;
      const rawValue = process.env[envKey];
      
      if (rawValue !== undefined) {
        (this.env as Record<string, unknown>)[envKey] = this.parseValue(envKey, rawValue);
      } else if (defaultValues[envKey] !== undefined) {
        (this.env as Record<string, unknown>)[envKey] = defaultValues[envKey];
      }
    }
    
    this.initialized = true;
  }

  /**
   * 解析环境变量值
   */
  private parseValue<K extends keyof EnvSchema>(key: K, value: string): EnvSchema[K] {
    // 根据类型解析值
    switch (key) {
      case 'MCP_PORT':
      case 'MCP_SESSION_TIMEOUT':
        return parseInt(value, 10) as EnvSchema[K];
      default:
        return value as EnvSchema[K];
    }
  }

  /**
   * 验证环境变量
   * @throws Error 如果必需的环境变量缺失或验证失败
   */
  public validate(): void {
    const errors: string[] = [];

    for (const key in envSchema) {
      const envKey = key as keyof EnvSchema;
      const schema = envSchema[envKey];
      const value = this.env[envKey];

      // 检查必需字段
      if (schema.required && value === undefined) {
        errors.push(`Required environment variable ${envKey} is missing`);
        continue;
      }

      // 验证值
      if (value !== undefined && schema.validate) {
        const isValid = schema.validate(String(value));
        if (!isValid) {
          errors.push(schema.errorMessage || `Invalid value for ${envKey}`);
        }
      }
    }

    if (errors.length > 0) {
      throw new Error(`Environment validation failed:\n${errors.join('\n')}`);
    }
  }

  /**
   * 获取指定的环境变量
   * @param key 环境变量名
   * @returns 环境变量值
   */
  public get<K extends keyof EnvSchema>(key: K): EnvSchema[K] {
    if (!this.initialized) {
      this.load();
    }
    return this.env[key] as EnvSchema[K];
  }

  /**
   * 获取所有环境变量
   * @returns 所有环境变量的对象
   */
  public getAll(): Partial<EnvSchema> {
    if (!this.initialized) {
      this.load();
    }
    return { ...this.env };
  }

  /**
   * 设置环境变量(仅用于测试)
   * @param key 环境变量名
   * @param value 环境变量值
   */
  public set<K extends keyof EnvSchema>(key: K, value: EnvSchema[K]): void {
    this.env[key] = value;
  }

  /**
   * 检查环境变量是否存在
   * @param key 环境变量名
   * @returns 是否存在
   */
  public has(key: keyof EnvSchema): boolean {
    return this.env[key] !== undefined;
  }

  /**
   * 获取当前运行环境
   * @returns 运行环境
   */
  public isProduction(): boolean {
    return this.get('NODE_ENV') === 'production';
  }

  public isDevelopment(): boolean {
    return this.get('NODE_ENV') === 'development';
  }

  public isTest(): boolean {
    return this.get('NODE_ENV') === 'test';
  }

  /**
   * 打印环境变量配置(隐藏敏感信息)
   */
  public print(): void {
    const config = this.getAll();
    logger.info('Environment Configuration:');
    for (const key in config) {
      const value = config[key as keyof EnvSchema];
      // 这里可以添加敏感信息过滤逻辑
      logger.info(`  ${key}: ${value}`);
    }
  }
}

/**
 * 导出单例实例
 */
export const env = new EnvManager();



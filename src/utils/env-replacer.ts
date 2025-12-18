/**
 * 环境变量替换工具
 * 
 * 支持在 JSON 配置中使用环境变量占位符:
 * - ${VAR_NAME} - 使用环境变量,如果不存在则抛出错误
 * - ${VAR_NAME:default} - 使用环境变量,如果不存在则使用默认值
 * 
 * 使用示例:
 * ```typescript
 * const result = replaceEnvVariables({
 *   baseUrl: "${API_BASE_URL:https://api.example.com}",
 *   token: "${API_TOKEN}"
 * });
 * ```
 */

import { logger } from './logger.js';

/**
 * 环境变量占位符的正则表达式
 * 匹配格式: ${VAR_NAME} 或 ${VAR_NAME:default_value}
 */
const ENV_PATTERN = /\$\{([^}:]+)(?::([^}]*))?\}/g;

/**
 * 环境变量替换错误
 */
export class EnvReplacementError extends Error {
  constructor(
    message: string,
    public readonly variable: string,
    public readonly path?: string
  ) {
    super(message);
    this.name = 'EnvReplacementError';
  }
}

/**
 * 替换选项
 */
export interface ReplaceOptions {
  /** 是否允许未定义的环境变量(如果为 true,未定义的变量将保持原样) */
  allowUndefined?: boolean;
  /** 当前处理的路径(用于错误提示) */
  path?: string;
  /** 自定义环境变量源(默认使用 process.env) */
  env?: Record<string, string | undefined>;
}

/**
 * 替换字符串中的环境变量占位符
 * 
 * @param str - 包含占位符的字符串
 * @param options - 替换选项
 * @returns 替换后的字符串
 * @throws EnvReplacementError 如果必需的环境变量不存在
 */
export function replaceEnvInString(
  str: string,
  options: ReplaceOptions = {}
): string {
  const { allowUndefined = false, path = '', env = process.env } = options;
  
  return str.replace(ENV_PATTERN, (match, varName: string, defaultValue?: string) => {
    const envValue = env[varName];
    
    // 如果环境变量存在,直接使用
    if (envValue !== undefined) {
      return envValue;
    }
    
    // 如果有默认值,使用默认值
    if (defaultValue !== undefined) {
      logger.debug(`Using default value for ${varName}: ${defaultValue}`, { path });
      return defaultValue;
    }
    
    // 如果允许未定义,保持原样
    if (allowUndefined) {
      logger.warn(`Environment variable ${varName} is not defined, keeping placeholder`, { path });
      return match;
    }
    
    // 否则抛出错误
    throw new EnvReplacementError(
      `Environment variable ${varName} is not defined and no default value provided`,
      varName,
      path
    );
  });
}

/**
 * 递归替换对象中所有字符串值的环境变量
 * 
 * @param obj - 要处理的对象
 * @param options - 替换选项
 * @returns 替换后的对象(会修改原对象)
 */
export function replaceEnvVariables<T>(
  obj: T,
  options: ReplaceOptions = {}
): T {
  if (obj === null || obj === undefined) {
    return obj;
  }

  // 处理字符串
  if (typeof obj === 'string') {
    return replaceEnvInString(obj, options) as T;
  }

  // 处理数组
  if (Array.isArray(obj)) {
    return obj.map((item, index) => 
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      replaceEnvVariables(item, {
        ...options,
        path: options.path ? `${options.path}[${index}]` : `[${index}]`
      })
    ) as T;
  }

  // 处理对象
  if (typeof obj === 'object') {
    const result = { ...obj };
    for (const key in result) {
      if (Object.prototype.hasOwnProperty.call(result, key)) {
        const newPath = options.path ? `${options.path}.${key}` : key;
        result[key] = replaceEnvVariables(result[key], {
          ...options,
          path: newPath
        });
      }
    }
    return result;
  }

  // 其他类型直接返回
  return obj;
}

/**
 * 验证字符串中是否包含环境变量占位符
 * 
 * @param str - 要检查的字符串
 * @returns 是否包含环境变量占位符
 */
export function hasEnvPlaceholder(str: string): boolean {
  return ENV_PATTERN.test(str);
}

/**
 * 提取字符串中所有的环境变量名称
 * 
 * @param str - 要分析的字符串
 * @returns 环境变量名称数组
 */
export function extractEnvVariables(str: string): string[] {
  const variables: string[] = [];
  const regex = new RegExp(ENV_PATTERN);
  let match;
  
  while ((match = regex.exec(str)) !== null) {
    variables.push(match[1]);
  }
  
  return variables;
}

/**
 * 验证对象中所有必需的环境变量是否已定义
 * 
 * @param obj - 要验证的对象
 * @param options - 验证选项
 * @returns 验证结果 { valid: boolean, missing: string[] }
 */
export function validateEnvVariables(
  obj: unknown,
  options: ReplaceOptions = {}
): { valid: boolean; missing: string[] } {
  const { env = process.env } = options;
  const missing = new Set<string>();

  function scan(value: unknown, path = ''): void {
    if (typeof value === 'string') {
      const regex = new RegExp(ENV_PATTERN);
      let match;
      
      while ((match = regex.exec(value)) !== null) {
        const varName = match[1];
        const hasDefault = match[2] !== undefined;
        
        // 只检查没有默认值的环境变量
        if (!hasDefault && env[varName] === undefined) {
          missing.add(varName);
        }
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => {
        scan(item, path ? `${path}[${index}]` : `[${index}]`);
      });
    } else if (value !== null && typeof value === 'object') {
      for (const key in value) {
        if (Object.prototype.hasOwnProperty.call(value, key)) {
          const newPath = path ? `${path}.${key}` : key;
          scan((value as Record<string, unknown>)[key], newPath);
        }
      }
    }
  }

  scan(obj);

  return {
    valid: missing.size === 0,
    missing: Array.from(missing)
  };
}

/**
 * 类型转换辅助函数
 * 根据原始值的类型转换环境变量值
 * 
 * @param value - 环境变量值(字符串)
 * @param originalType - 原始值的类型
 * @returns 转换后的值
 */
export function convertEnvValue(value: string, originalType: unknown): unknown {
  // 如果原始值是数字,尝试转换为数字
  if (typeof originalType === 'number') {
    const num = Number(value);
    if (!isNaN(num)) {
      return num;
    }
  }
  
  // 如果原始值是布尔值,转换为布尔值
  if (typeof originalType === 'boolean') {
    return value.toLowerCase() === 'true' || value === '1';
  }
  
  // 默认返回字符串
  return value;
}

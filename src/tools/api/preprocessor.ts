/**
 * 请求预处理器注册表
 */

import { type RequestPreprocessor } from './types.js';
import { logger } from '../../utils/logger.js';

/**
 * 预处理器注册表
 */
export class PreprocessorRegistry {
  private static preprocessors = new Map<string, RequestPreprocessor>();

  /**
   * 注册预处理器
   */
  static register(preprocessor: RequestPreprocessor): void {
    if (this.preprocessors.has(preprocessor.name)) {
      logger.warn(`Preprocessor ${preprocessor.name} is already registered, overwriting`);
    }
    
    this.preprocessors.set(preprocessor.name, preprocessor);
    logger.debug(`Registered preprocessor: ${preprocessor.name}`);
  }

  /**
   * 批量注册预处理器
   */
  static registerMany(preprocessors: RequestPreprocessor[]): void {
    for (const preprocessor of preprocessors) {
      this.register(preprocessor);
    }
  }

  /**
   * 获取预处理器
   */
  static get(name: string): RequestPreprocessor | undefined {
    return this.preprocessors.get(name);
  }

  /**
   * 检查预处理器是否存在
   */
  static has(name: string): boolean {
    return this.preprocessors.has(name);
  }

  /**
   * 注销预处理器
   */
  static unregister(name: string): boolean {
    const result = this.preprocessors.delete(name);
    if (result) {
      logger.debug(`Unregistered preprocessor: ${name}`);
    }
    return result;
  }

  /**
   * 获取所有已注册的预处理器名称
   */
  static getAll(): string[] {
    return Array.from(this.preprocessors.keys());
  }

  /**
   * 清空所有预处理器
   */
  static clear(): void {
    this.preprocessors.clear();
    logger.debug('Cleared all preprocessors');
  }
}

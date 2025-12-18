/**
 * JSON配置加载器 - 通过环境变量映射key加载对应的JSON配置文件
 */

import { type ToolConfig } from '../types.js';
import { ApiToolLoader } from './loader.js';
import { logger } from '../../utils/logger.js';
import {
  getJsonFilePathsByKeys,
  findConfigMapping,
  getAvailableConfigKeys,
} from './json-config-mapping.js';

/**
 * JSON配置加载器类
 */
export class JsonConfigLoader {
  /**
   * 从环境变量配置的映射keys加载JSON配置
   * @param configKeys - 配置keys，多个用逗号分隔，如 "kingdee_basic,kingdee_finance"
   * @returns 加载的工具配置列表
   */
  static async loadFromConfigKeys(configKeys: string): Promise<ToolConfig[]> {
    if (!configKeys || configKeys.trim() === '') {
      logger.warn('No JSON config keys provided');
      return [];
    }

    // 分割并清理配置keys
    const keys = configKeys
      .split(',')
      .map((key) => key.trim())
      .filter((key) => key.length > 0);

    if (keys.length === 0) {
      logger.warn('No valid JSON config keys found');
      return [];
    }

    logger.info(`Loading JSON configs for keys: ${keys.join(', ')}`);

    // 验证配置keys
    const availableKeys = getAvailableConfigKeys();
    const invalidKeys = keys.filter((key) => !availableKeys.includes(key));
    
    if (invalidKeys.length > 0) {
      logger.warn(`Invalid JSON config keys: ${invalidKeys.join(', ')}`, {
        availableKeys,
      });
    }

    const validKeys = keys.filter((key) => availableKeys.includes(key));
    
    if (validKeys.length === 0) {
      logger.error('No valid JSON config keys provided', {
        provided: keys,
        available: availableKeys,
      });
      return [];
    }

    // 记录加载的配置信息
    for (const key of validKeys) {
      const mapping = findConfigMapping(key);
      if (mapping) {
        logger.info(`Loading config: ${mapping.name}`, {
          key: mapping.key,
          description: mapping.description,
          files: mapping.files,
        });
      }
    }

    // 获取所有JSON文件路径
    const jsonFilePaths = getJsonFilePathsByKeys(validKeys);

    logger.info(`Found ${jsonFilePaths.length} JSON config files to load`);

    // 加载所有JSON配置文件
    const allTools: ToolConfig[] = [];
    let successCount = 0;
    let failCount = 0;

    for (const filePath of jsonFilePaths) {
      try {
        logger.debug(`Loading JSON config from: ${filePath}`);
        const tools = await ApiToolLoader.loadFromFile(filePath);
        allTools.push(...tools);
        successCount++;
        logger.info(`Successfully loaded ${tools.length} tools from ${filePath}`);
      } catch (error) {
        failCount++;
        const errorMessage = error instanceof Error ? error.message : String(error);
        logger.error(`Failed to load JSON config from ${filePath}`, {
          error: errorMessage,
        });
      }
    }

    logger.info(`JSON config loading completed`, {
      totalFiles: jsonFilePaths.length,
      successFiles: successCount,
      failedFiles: failCount,
      totalTools: allTools.length,
    });

    return allTools;
  }

  /**
   * 列出所有可用的配置keys及其描述
   */
  static listAvailableConfigs(): void {
    const availableKeys = getAvailableConfigKeys();
    
    logger.info('Available JSON config keys:');
    
    for (const key of availableKeys) {
      const mapping = findConfigMapping(key);
      if (mapping) {
        logger.info(`  - ${key}: ${mapping.name}`, {
          description: mapping.description,
          files: mapping.files.length,
        });
      }
    }
  }

  /**
   * 验证配置keys是否有效
   */
  static validateConfigKeys(configKeys: string): {
    valid: boolean;
    validKeys: string[];
    invalidKeys: string[];
  } {
    const keys = configKeys
      .split(',')
      .map((key) => key.trim())
      .filter((key) => key.length > 0);

    const availableKeys = getAvailableConfigKeys();
    const validKeys = keys.filter((key) => availableKeys.includes(key));
    const invalidKeys = keys.filter((key) => !availableKeys.includes(key));

    return {
      valid: invalidKeys.length === 0 && validKeys.length > 0,
      validKeys,
      invalidKeys,
    };
  }
}

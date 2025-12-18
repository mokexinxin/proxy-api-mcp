/**
 * API 工具加载器 - 从 JSON 文件加载 API 工具配置
 */

import fs from 'fs/promises';
import path from 'path';
import { type ApiToolsConfigFile, type ApiToolConfig } from './types.js';
import { ApiToolBuilder } from './builder.js';
import { type ToolConfig } from '../types.js';
import { logger } from '../../utils/logger.js';
import { replaceEnvVariables, validateEnvVariables } from '../../utils/env-replacer.js';

/**
 * API 工具加载器类
 */
export class ApiToolLoader {
  /**
   * 从 JSON 文件加载 API 工具配置
   */
  static async loadFromFile(filePath: string): Promise<ToolConfig[]> {
    try {
      logger.info(`Loading API tools from: ${filePath}`);

      // 读取文件内容
      const content = await fs.readFile(filePath, 'utf-8');
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      let configFile: ApiToolsConfigFile = JSON.parse(content);

      // 验证并替换环境变量
      const validation = validateEnvVariables(configFile);
      if (!validation.valid) {
        logger.warn(
          `Missing required environment variables in ${filePath}: ${validation.missing.join(', ')}`
        );
      }

      // 替换环境变量
      logger.debug('Replacing environment variables in API tools config');
      configFile = replaceEnvVariables(configFile, {
        path: filePath
      });

      // 验证配置文件格式
      this.validateConfigFile(configFile);

      // 应用全局配置
      const apiConfigs = this.applyGlobalConfig(configFile);

      // 验证和构建工具
      const tools: ToolConfig[] = [];
      const errors: { name: string; errors: string[] }[] = [];

      for (const apiConfig of apiConfigs) {
        // 验证配置
        const validation = ApiToolBuilder.validate(apiConfig);
        if (!validation.valid) {
          errors.push({
            name: apiConfig.name,
            errors: validation.errors,
          });
          continue;
        }

        // 构建工具
        try {
          const tool = ApiToolBuilder.build(apiConfig);
          tools.push(tool);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          logger.error(`Failed to build API tool: ${apiConfig.name}`, {
            error: errorMessage,
          });
          errors.push({
            name: apiConfig.name,
            errors: [errorMessage],
          });
        }
      }

      // 报告结果
      logger.info(`Loaded ${tools.length} API tools from ${filePath}`, {
        successful: tools.length,
        failed: errors.length,
      });

      if (errors.length > 0) {
        logger.warn('Some API tools failed to load:', { errors });
      }

      return tools;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to load API tools from ${filePath}`, {
        error: errorMessage,
      });
      throw new Error(`Failed to load API tools: ${errorMessage}`);
    }
  }

  /**
   * 从多个文件加载 API 工具配置
   */
  static async loadFromFiles(filePaths: string[]): Promise<ToolConfig[]> {
    const allTools: ToolConfig[] = [];

    for (const filePath of filePaths) {
      try {
        const tools = await this.loadFromFile(filePath);
        allTools.push(...tools);
      } catch (error) {
        logger.error(`Skipping file ${filePath} due to error`);
      }
    }

    return allTools;
  }

  /**
   * 从目录加载所有 JSON 配置文件
   */
  static async loadFromDirectory(dirPath: string): Promise<ToolConfig[]> {
    try {
      logger.info(`Loading API tools from directory: ${dirPath}`);

      const files = await fs.readdir(dirPath);
      const jsonFiles = files
        .filter(file => file.endsWith('.json'))
        .map(file => path.join(dirPath, file));

      if (jsonFiles.length === 0) {
        logger.warn(`No JSON files found in directory: ${dirPath}`);
        return [];
      }

      return this.loadFromFiles(jsonFiles);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to load API tools from directory ${dirPath}`, {
        error: errorMessage,
      });
      throw new Error(`Failed to load API tools from directory: ${errorMessage}`);
    }
  }

  /**
   * 从 JSON 字符串加载配置
   */
  static loadFromJson(jsonString: string): ToolConfig[] {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      let configFile: ApiToolsConfigFile = JSON.parse(jsonString);
      this.validateConfigFile(configFile);

      // 验证并替换环境变量
      const validation = validateEnvVariables(configFile);
      if (!validation.valid) {
        logger.warn(
          `Missing required environment variables: ${validation.missing.join(', ')}`
        );
      }

      // 替换环境变量
      configFile = replaceEnvVariables(configFile);

      const apiConfigs = this.applyGlobalConfig(configFile);
      return ApiToolBuilder.buildBatch(apiConfigs);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to load API tools from JSON string', {
        error: errorMessage,
      });
      throw new Error(`Failed to load API tools from JSON: ${errorMessage}`);
    }
  }

  /**
   * 验证配置文件格式
   */
  private static validateConfigFile(configFile: ApiToolsConfigFile): void {
    if (!configFile.version) {
      throw new Error('Config file version is required');
    }

    if (!configFile.tools || !Array.isArray(configFile.tools)) {
      throw new Error('Config file must contain a tools array');
    }

    if (configFile.tools.length === 0) {
      logger.warn('Config file contains no tools');
    }
  }

  /**
   * 应用全局配置到各个工具
   */
  private static applyGlobalConfig(
    configFile: ApiToolsConfigFile
  ): ApiToolConfig[] {
    const globals = configFile.globals || {};

    return configFile.tools.map(tool => {
      const mergedTool: ApiToolConfig = { ...tool };

      // 应用全局 baseUrl
      if (!mergedTool.baseUrl && globals.baseUrl) {
        mergedTool.baseUrl = globals.baseUrl;
      }

      // 应用全局 timeout
      if (!mergedTool.timeout && globals.timeout) {
        mergedTool.timeout = globals.timeout;
      }

      // 合并全局 headers
      if (globals.headers) {
        mergedTool.headers = {
          ...globals.headers,
          ...mergedTool.headers,
        };
      }

      // 应用全局认证配置
      if (!mergedTool.auth && globals.auth) {
        mergedTool.auth = globals.auth;
      }

      return mergedTool;
    });
  }

  /**
   * 监听配置文件变化并自动重新加载
   */
  static watch(
    filePath: string,
    callback: (tools: ToolConfig[]) => void
  ): () => void {
    let watcher: ReturnType<typeof fs.watch> | null = null;
    let reloadTimeout: NodeJS.Timeout | null = null;

    const reload = async () => {
      try {
        const tools = await this.loadFromFile(filePath);
        callback(tools);
      } catch (error) {
        logger.error('Failed to reload API tools', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    };

    void (async () => {
      try {
        watcher = fs.watch(filePath);
        
        for await (const event of watcher) {
          if (event.eventType === 'change') {
            // 防抖处理,避免频繁重载
            if (reloadTimeout) {
              clearTimeout(reloadTimeout);
            }
            // eslint-disable-next-line @typescript-eslint/no-misused-promises
            reloadTimeout = setTimeout(reload, 1000);
          }
        }
      } catch (error) {
        logger.error('Failed to watch API tools config file', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    })();

    // 返回取消监听的函数
    return () => {
      if (reloadTimeout) {
        clearTimeout(reloadTimeout);
      }
      if (watcher) {
        // watcher is an AsyncIterator, cannot be closed directly
        // Use a different approach for cleanup if needed
      }
    };
  }
}

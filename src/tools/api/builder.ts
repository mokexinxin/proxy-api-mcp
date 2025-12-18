/**
 * API 工具构建器 - 从 API 配置生成 MCP 工具
 */

import { type ToolConfig } from '../types.js';
import { type ApiToolConfig, type ApiParameter } from './types.js';
import { ApiExecutor } from './executor.js';
import { logger } from '../../utils/logger.js';

/**
 * API 工具构建器类
 */
export class ApiToolBuilder {
  /**
   * 从 API 配置构建 MCP 工具配置
   */
  static build(apiConfig: ApiToolConfig): ToolConfig {
    // 生成输入 Schema
    const inputSchema = this.buildInputSchema(apiConfig);

    // 创建工具配置
    const toolConfig: ToolConfig = {
      name: apiConfig.name,
      title: apiConfig.title,
      description: apiConfig.description,
      inputSchema,
      handler: async (args, context) => {
        // 创建 API 执行器
        const executor = new ApiExecutor(apiConfig);

        try {
          // 执行 API 请求
          const data = await executor.execute(args);

          // 构建成功响应
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(data, null, 2),
              },
            ],
            structuredContent: {
              success: true,
              data,
              timestamp: context.timestamp,
            },
          };
        } catch (error) {
          // 构建错误响应
          const errorMessage = error instanceof Error ? error.message : String(error);
          
          logger.error(`API tool ${apiConfig.name} execution failed`, {
            error: errorMessage,
          });

          return {
            content: [
              {
                type: 'text',
                text: `Error: ${errorMessage}`,
              },
            ],
            structuredContent: {
              success: false,
              error: errorMessage,
              timestamp: context.timestamp,
            },
            isError: true,
          };
        }
      },
    };

    return toolConfig;
  }

  /**
   * 构建输入 Schema
   */
  private static buildInputSchema(apiConfig: ApiToolConfig): Record<string, unknown> {
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    // 处理参数定义
    if (apiConfig.parameters) {
      for (const param of apiConfig.parameters) {
        // body 位置的参数单独处理
        if (param.in === 'body') {
          continue;
        }

        properties[param.name] = this.parameterToJsonSchema(param);

        if (param.required) {
          required.push(param.name);
        }
      }
    }

    // 处理请求体 Schema
    if (apiConfig.requestBody) {
      const bodySchema = apiConfig.requestBody.schema;
      
      if (bodySchema.type === 'object' && bodySchema.properties) {
        // 将请求体的 properties 合并到顶层
        const bodyProperties = bodySchema.properties as Record<string, unknown>;
        Object.assign(properties, bodyProperties);

        // 添加必需字段
        if (apiConfig.requestBody.required && bodySchema.required) {
          const bodyRequired = bodySchema.required as string[];
          required.push(...bodyRequired);
        }
      } else {
        // 非 object 类型的请求体,添加为 'body' 字段
        properties.body = bodySchema;
        if (apiConfig.requestBody.required) {
          required.push('body');
        }
      }
    }

    return {
      type: 'object',
      properties,
      ...(required.length > 0 && { required }),
    };
  }

  /**
   * 将参数定义转换为 JSON Schema
   */
  private static parameterToJsonSchema(param: ApiParameter): Record<string, unknown> {
    const schema: Record<string, unknown> = {
      type: param.type,
    };

    if (param.description) {
      schema.description = param.description;
    }

    if (param.default !== undefined) {
      schema.default = param.default;
    }

    if (param.enum) {
      schema.enum = param.enum;
    }

    // 处理数组类型
    if (param.type === 'array' && param.items) {
      schema.items = param.items;
    }

    // 处理对象类型
    if (param.type === 'object' && param.properties) {
      const properties: Record<string, unknown> = {};
      const required: string[] = [];

      for (const [propName, propDef] of Object.entries(param.properties)) {
        properties[propName] = this.parameterToJsonSchema(propDef);
        if (propDef.required) {
          required.push(propName);
        }
      }

      schema.properties = properties;
      if (required.length > 0) {
        schema.required = required;
      }
    }

    return schema;
  }

  /**
   * 批量构建工具
   */
  static buildBatch(apiConfigs: ApiToolConfig[]): ToolConfig[] {
    return apiConfigs
      .filter(config => config.enabled !== false)
      .map(config => this.build(config));
  }

  /**
   * 验证 API 配置
   */
  static validate(apiConfig: ApiToolConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!apiConfig.name || typeof apiConfig.name !== 'string') {
      errors.push('Tool name is required and must be a string');
    }

    if (!apiConfig.description || typeof apiConfig.description !== 'string') {
      errors.push('Tool description is required');
    }

    if (!apiConfig.method) {
      errors.push('HTTP method is required');
    }

    if (!apiConfig.baseUrl || typeof apiConfig.baseUrl !== 'string') {
      errors.push('Base URL is required');
    }

    if (!apiConfig.path || typeof apiConfig.path !== 'string') {
      errors.push('API path is required');
    }

    // 验证参数定义
    if (apiConfig.parameters) {
      for (const param of apiConfig.parameters) {
        if (!param.name) {
          errors.push(`Parameter name is required`);
        }
        if (!param.type) {
          errors.push(`Parameter ${param.name} type is required`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

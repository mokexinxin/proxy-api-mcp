/**
 * 工具注册器
 */

import { ToolConfig } from '../tools/types.js';
import { ToolRegistrationError } from '../utils/errors.js';
import { SchemaValidator } from '../tools/validator.js';
import { logger } from '../utils/logger.js';

/**
 * 工具注册器类
 */
export class ToolRegistry {
  private tools: Map<string, ToolConfig> = new Map();

  /**
   * 注册单个工具
   */
  register(config: ToolConfig): void {
    // 验证工具配置
    this.validateToolConfig(config);

    // 检查工具名称唯一性
    if (this.tools.has(config.name)) {
      throw new ToolRegistrationError(
        `Tool already registered: ${config.name}`,
        { toolName: config.name }
      );
    }

    // 验证 inputSchema
    if (!SchemaValidator.isValidSchema(config.inputSchema)) {
      throw new ToolRegistrationError(
        `Invalid input schema for tool: ${config.name}`,
        { toolName: config.name, schema: config.inputSchema }
      );
    }

    // 验证 outputSchema (如果存在)
    if (config.outputSchema && !SchemaValidator.isValidSchema(config.outputSchema)) {
      throw new ToolRegistrationError(
        `Invalid output schema for tool: ${config.name}`,
        { toolName: config.name, schema: config.outputSchema }
      );
    }

    // 注册工具
    this.tools.set(config.name, config);
    
    logger.info(`Tool registered: ${config.name}`, {
      title: config.title,
      hasOutputSchema: !!config.outputSchema,
    });
  }

  /**
   * 批量注册工具
   */
  registerBatch(configs: ToolConfig[]): void {
    for (const config of configs) {
      this.register(config);
    }
  }

  /**
   * 获取工具配置
   */
  get(name: string): ToolConfig | undefined {
    return this.tools.get(name);
  }

  /**
   * 检查工具是否存在
   */
  has(name: string): boolean {
    return this.tools.has(name);
  }

  /**
   * 获取所有工具名称
   */
  getToolNames(): string[] {
    return Array.from(this.tools.keys());
  }

  /**
   * 获取所有工具配置
   */
  getAll(): ToolConfig[] {
    return Array.from(this.tools.values());
  }

  /**
   * 注销工具
   */
  unregister(name: string): boolean {
    const result = this.tools.delete(name);
    if (result) {
      logger.info(`Tool unregistered: ${name}`);
    }
    return result;
  }

  /**
   * 清空所有工具
   */
  clear(): void {
    const count = this.tools.size;
    this.tools.clear();
    logger.info(`All tools cleared (${count} tools)`);
  }

  /**
   * 获取工具数量
   */
  count(): number {
    return this.tools.size;
  }

  /**
   * 验证工具配置的完整性
   */
  private validateToolConfig(config: ToolConfig): void {
    // 验证必填字段
    if (!config.name || typeof config.name !== 'string') {
      throw new ToolRegistrationError('Tool name is required and must be a string');
    }

    if (!config.description || typeof config.description !== 'string') {
      throw new ToolRegistrationError(
        `Tool description is required: ${config.name}`
      );
    }

    if (!config.inputSchema || typeof config.inputSchema !== 'object') {
      throw new ToolRegistrationError(
        `Tool inputSchema is required: ${config.name}`
      );
    }

    if (!config.handler || typeof config.handler !== 'function') {
      throw new ToolRegistrationError(
        `Tool handler is required and must be a function: ${config.name}`
      );
    }

    // 验证名称格式(小写字母、数字和下划线)
    if (!/^[a-z0-9_]+$/.test(config.name)) {
      throw new ToolRegistrationError(
        `Invalid tool name format: ${config.name}. Use only lowercase letters, numbers, and underscores.`
      );
    }
  }

  /**
   * 转换为 MCP 工具列表格式
   */
  toMcpTools(): Array<{
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
  }> {
    return this.getAll().map(tool => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    }));
  }
}

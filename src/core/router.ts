/**
 * 工具路由器
 */

import { type ToolRegistry } from './registry.js';
import { type ToolContext, type ToolResult, type Middleware } from '../tools/types.js';
import { SchemaValidator } from '../tools/validator.js';
import {
  ToolNotFoundError,
  ToolExecutionError,
  toMcpError,
} from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * 工具路由器类
 */
export class ToolRouter {
  private middlewares: Middleware[] = [];

  constructor(private registry: ToolRegistry) {}

  /**
   * 添加中间件
   */
  use(middleware: Middleware): void {
    this.middlewares.push(middleware);
    logger.debug('Middleware added', { count: this.middlewares.length });
  }

  /**
   * 调用工具
   */
  async callTool(
    toolName: string,
    args: Record<string, unknown>,
    context: ToolContext
  ): Promise<ToolResult> {
    const startTime = Date.now();
    
    try {
      // 查找工具配置
      const toolConfig = this.registry.get(toolName);
      if (!toolConfig) {
        throw new ToolNotFoundError(toolName);
      }

      logger.debug(`Calling tool: ${toolName}`, { args, context });

      // 验证输入参数
      const validatedArgs = SchemaValidator.validateInput(
        args,
        toolConfig.inputSchema
      );

      // 创建执行函数
      const execute = async (): Promise<ToolResult> => {
        try {
          // 调用工具处理器
          const result = await toolConfig.handler(validatedArgs, context);

          // 验证输出结果(如果有 outputSchema)
          if (toolConfig.outputSchema && result.structuredContent) {
            SchemaValidator.validateOutput(
              result.structuredContent,
              toolConfig.outputSchema
            );
          }

          return result;
        } catch (error) {
          if (error instanceof Error) {
            throw new ToolExecutionError(toolName, error);
          }
          throw error;
        }
      };

      // 应用中间件
      const result = await this.applyMiddlewares(context, execute);

      const duration = Date.now() - startTime;
      logger.info(`Tool executed: ${toolName}`, {
        duration,
        success: !result.isError,
      });

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      const mcpError = toMcpError(error);
      
      logger.error(`Tool execution failed: ${toolName}`, {
        duration,
        error: mcpError.message,
        code: mcpError.code,
      });

      return {
        content: [
          {
            type: 'text',
            text: mcpError.message,
          },
        ],
        structuredContent: mcpError.toJSON(),
        isError: true,
      };
    }
  }

  /**
   * 应用中间件链
   */
  private async applyMiddlewares(
    context: ToolContext,
    finalHandler: () => Promise<ToolResult>
  ): Promise<ToolResult> {
    if (this.middlewares.length === 0) {
      return finalHandler();
    }

    let index = 0;

    const next = async (): Promise<ToolResult> => {
      if (index >= this.middlewares.length) {
        return finalHandler();
      }

      const middleware = this.middlewares[index++];
      return middleware(context, next);
    };

    return next();
  }

  /**
   * 批量调用工具(并行)
   */
  async callToolsBatch(
    calls: {
      toolName: string;
      args: Record<string, unknown>;
      context: ToolContext;
    }[]
  ): Promise<ToolResult[]> {
    return Promise.all(
      calls.map(({ toolName, args, context }) =>
        this.callTool(toolName, args, context)
      )
    );
  }
}

/**
 * MCP Server 封装
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { ToolRegistry } from './registry.js';
import { ToolRouter } from './router.js';
import { SessionManager } from './session.js';
import { type ServerConfig, type ToolConfig, type ToolContext } from '../tools/types.js';
import { logger } from '../utils/logger.js';
import { toMcpError } from '../utils/errors.js';

/**
 * MCP 服务器封装类
 */
export class McpServer {
  private server: Server;
  private registry: ToolRegistry;
  private router: ToolRouter;
  private sessionManager: SessionManager;

  constructor(config: ServerConfig) {
    // 初始化 MCP Server
    this.server = new Server(
      {
        name: config.name,
        version: config.version,
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // 初始化组件
    this.registry = new ToolRegistry();
    this.router = new ToolRouter(this.registry);
    this.sessionManager = new SessionManager(config.sessionTimeout);

    // 注册工具
    if (config.tools) {
      this.registerTools(config.tools);
    }

    // 设置 MCP Server 处理器
    this.setupHandlers();

    logger.info(`MCP Server initialized: ${config.name} v${config.version}`, {
      toolCount: this.registry.count(),
      transport: config.transport,
    });
  }

  /**
   * 注册工具
   */
  registerTool(config: ToolConfig): void {
    this.registry.register(config);
  }

  /**
   * 批量注册工具
   */
  registerTools(configs: ToolConfig[]): void {
    this.registry.registerBatch(configs);
  }

  /**
   * 获取工具注册器
   */
  getRegistry(): ToolRegistry {
    return this.registry;
  }

  /**
   * 获取工具路由器
   */
  getRouter(): ToolRouter {
    return this.router;
  }

  /**
   * 获取会话管理器
   */
  getSessionManager(): SessionManager {
    return this.sessionManager;
  }

  /**
   * 获取底层 MCP Server 实例
   */
  getServer(): Server {
    return this.server;
  }

  /**
   * 设置 MCP Server 处理器
   */
  private setupHandlers(): void {
    // 处理工具列表请求
    this.server.setRequestHandler(ListToolsRequestSchema, () => {
      logger.debug('Handling tools/list request');
      return {
        tools: this.registry.toMcpTools(),
      };
    });

    // 处理工具调用请求
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      logger.debug(`Handling tools/call request: ${name}`);

      // 创建工具执行上下文
      const context: ToolContext = {
        timestamp: Date.now(),
        metadata: request.params._meta,
      };

      try {
        // 调用工具
        const result = await this.router.callTool(
          name,
          args || {},
          context
        );

        // 如果是错误结果,返回错误响应
        if (result.isError && result.structuredContent) {
          const errorData = result.structuredContent as {
            code: number;
            message: string;
            data?: unknown;
          };
          
          return {
            content: result.content,
            isError: true,
            _meta: {
              error: errorData,
            },
          };
        }

        return {
          content: result.content,
          ...(result.structuredContent && {
            _meta: { structuredContent: result.structuredContent },
          }),
        };
      } catch (error) {
        const mcpError = toMcpError(error);
        logger.error('Tool call error', mcpError.toJSON());

        return {
          content: [
            {
              type: 'text',
              text: mcpError.message,
            },
          ],
          isError: true,
          _meta: {
            error: mcpError.toJSON(),
          },
        };
      }
    });
  }

  /**
   * 启动会话清理
   */
  startSessionCleanup(interval?: number): void {
    this.sessionManager.startCleanup(interval);
  }

  /**
   * 关闭服务器
   */
  async close(): Promise<void> {
    logger.info('Closing MCP Server...');
    
    // 停止会话清理
    this.sessionManager.destroy();
    
    // 清空工具注册
    this.registry.clear();
    
    // 关闭 MCP Server
    await this.server.close();
    
    logger.info('MCP Server closed');
  }
}

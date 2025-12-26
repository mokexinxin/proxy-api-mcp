/**
 * Streamable HTTP 传输层
 */

import express, { type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { type McpServer } from '../server.js';
import { logger } from '../../utils/logger.js';

/**
 * HTTP 服务器配置
 */
export interface HttpServerConfig {
  port: number;
  path?: string;
}

/**
 * 启动 Streamable HTTP 传输模式的 MCP 服务
 */
export function startHttpServer(
  mcpServer: McpServer,
  config: HttpServerConfig
): void {
  const { port, path = '/mcp' } = config;

  logger.info('Starting MCP Server with Streamable HTTP transport', {
    port,
    path,
  });

  const app = express();
  app.use(express.json());

  // 存储传输实例
  const transports: Record<string, StreamableHTTPServerTransport> = {};

  // 处理 POST 请求(客户端发送消息)
  app.post(path, async (req: Request, res: Response) => {
    const sessionId = req.headers['mcp-session-id'] as string | undefined;
    let transport: StreamableHTTPServerTransport;

    try {
      if (sessionId && transports[sessionId]) {
        // 复用现有会话
        transport = transports[sessionId];
        logger.debug(`Reusing session: ${sessionId}`);
      } else if (!sessionId && (req.body as {method?: string}).method === 'initialize') {
        // 创建新会话
        transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (id) => {
            transports[id] = transport;
            mcpServer.getSessionManager().create(id);
            logger.info(`Session initialized: ${id}`);
          },
          onsessionclosed: (id) => {
            delete transports[id];
            mcpServer.getSessionManager().close(id);
            logger.info(`Session closed: ${id}`);
          },
        });

        transport.onclose = () => {
          if (transport.sessionId) {
            delete transports[transport.sessionId];
            mcpServer.getSessionManager().close(transport.sessionId);
          }
        };

        // 连接 MCP Server
        await mcpServer.getServer().connect(transport);
      } else {
        res.status(400).json({
          jsonrpc: '2.0',
          error: {
            code: -32000,
            message: 'Invalid session or request',
          },
          id: null,
        });
        return;
      }

      // 更新会话活跃时间
      if (transport.sessionId) {
        mcpServer.getSessionManager().touch(transport.sessionId);
      }

      // 处理请求
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      logger.error('Error handling POST request', {
        error: error instanceof Error ? error.message : String(error),
      });
      
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: {
            code: -32603,
            message: 'Internal error',
          },
          id: null,
        });
      }
    }
  });

  // 处理 GET 请求(SSE 流,用于服务端推送)
  app.get(path, async (req: Request, res: Response) => {
    const sessionId = req.headers['mcp-session-id'] as string;
    const transport = transports[sessionId];

    if (!transport) {
      res.status(400).send('Invalid session');
      return;
    }

    try {
      // 更新会话活跃时间
      mcpServer.getSessionManager().touch(sessionId);
      
      await transport.handleRequest(req, res);
    } catch (error) {
      logger.error('Error handling GET request', {
        error: error instanceof Error ? error.message : String(error),
        sessionId,
      });
      
      if (!res.headersSent) {
        res.status(500).send('Internal error');
      }
    }
  });

  // 处理 DELETE 请求(关闭会话)
  app.delete(path, async (req: Request, res: Response) => {
    const sessionId = req.headers['mcp-session-id'] as string;
    const transport = transports[sessionId];

    if (!transport) {
      res.status(400).send('Invalid session');
      return;
    }

    try {
      await transport.handleRequest(req, res);
      
      // 清理会话
      delete transports[sessionId];
      mcpServer.getSessionManager().close(sessionId);
    } catch (error) {
      logger.error('Error handling DELETE request', {
        error: error instanceof Error ? error.message : String(error),
        sessionId,
      });
      
      if (!res.headersSent) {
        res.status(500).send('Internal error');
      }
    }
  });

  // 健康检查端点
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      sessions: mcpServer.getSessionManager().count(),
      tools: mcpServer.getRegistry().count(),
    });
  });

  // 启动 HTTP 服务器
  const server = app.listen(port, () => {
    logger.info(`HTTP server listening on port ${port}`, {
      endpoint: `http://localhost:${port}${path}`,
      health: `http://localhost:${port}/health`,
    });
  });

  // 启动会话清理
  mcpServer.startSessionCleanup();

  // 处理进程退出
  const shutdown = async () => {
    logger.info('Shutting down HTTP server...');
    
    server.close(() => {
      logger.info('HTTP server closed');
    });
    
    await mcpServer.close();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

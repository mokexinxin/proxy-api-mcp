/**
 * Stdio 传输层
 */

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { type McpServer } from '../server.js';
import { logger } from '../../utils/logger.js';

/**
 * 启动 Stdio 传输模式的 MCP 服务
 */
export async function startStdioServer(server: McpServer): Promise<void> {
  logger.info('Starting MCP Server with Stdio transport');

  // 创建 Stdio 传输
  const transport = new StdioServerTransport();

  // 连接 MCP Server
  await server.getServer().connect(transport);

  logger.info('Stdio transport connected, server is ready');

  // 处理进程退出
  process.on('SIGINT', () => {
    void (async () => {
      logger.info('Received SIGINT, closing server...');
      await server.close();
      process.exit(0);
    })();
  });

  process.on('SIGTERM', () => {
    void (async () => {
      logger.info('Received SIGTERM, closing server...');
      await server.close();
      process.exit(0);
    })();
  });
}

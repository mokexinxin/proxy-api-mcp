#!/usr/bin/env node

/**
 * MCP Server 启动入口
 */

import 'dotenv/config';
import { McpServer } from './core/server.js';
import { startStdioServer } from './core/transports/stdio.js';
import { startHttpServer } from './core/transports/http.js';
// import { echoTool } from './tools/examples/echo.js';
import { ApiToolLoader, JsonConfigLoader } from './tools/api/index.js';
import { logger } from './utils/logger.js';
import { env } from './config/env.js';

/**
 * 从环境变量读取配置
 */
function getConfig() {
  return {
    name: 'definesys-mcp',
    version: '1.0.0',
    transport: env.get('MCP_TRANSPORT'),
    port: env.get('MCP_PORT'),
    sessionTimeout: env.get('MCP_SESSION_TIMEOUT'),
    logLevel: env.get('MCP_LOG_LEVEL'),
  };
}

/**
 * 主函数
 */
async function main() {
  // 验证环境变量
  try {
    env.validate();
  } catch (error) {
    logger.error('Environment validation failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }

  const config = getConfig();

  // 设置日志级别
  logger.setLevel(config.logLevel);

  // 开发环境下打印配置
  if (env.isDevelopment()) {
    env.print();
  }

  // 创建 MCP Server
  const server = new McpServer(config);

  // 注册示例工具
  // server.registerTool(echoTool);

  // 加载 JSON 配置映射工具（优先级高）
  const jsonConfigKeys = env.get('MCP_JSON_CONFIG');
  
  if (jsonConfigKeys && jsonConfigKeys.trim() !== '') {
    try {
      logger.info(`Loading JSON config mappings: ${jsonConfigKeys}`);
      const jsonTools = await JsonConfigLoader.loadFromConfigKeys(jsonConfigKeys);
      
      if (jsonTools.length > 0) {
        server.registerTools(jsonTools);
        logger.info(`Loaded ${jsonTools.length} tools from JSON config mappings`);
      } else {
        logger.warn('No tools loaded from JSON config mappings');
      }
    } catch (error) {
      logger.error('Failed to load JSON config mappings', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  } else {
    logger.info('No JSON config mappings specified (MCP_JSON_CONFIG not set)');
  }

  // 加载 API 工具配置（仅在配置环境变量时）
  const apiToolsConfigPath = env.get('MCP_API_TOOLS_CONFIG');

  if (apiToolsConfigPath && apiToolsConfigPath.trim() !== '') {
    try {
      logger.info(`Loading API tools from: ${apiToolsConfigPath}`);
      const apiTools = await ApiToolLoader.loadFromFile(apiToolsConfigPath);

      if (apiTools.length > 0) {
        server.registerTools(apiTools);
        logger.info(`Loaded ${apiTools.length} API tools`);
      } else {
        logger.warn('No API tools loaded');
      }
    } catch (error) {
      logger.warn('Failed to load API tools, continuing without them', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  } else {
    logger.info('No API tools config specified (MCP_API_TOOLS_CONFIG not set)');
  }

  logger.info('Registered tools:', {
    tools: server.getRegistry().getToolNames(),
  });

  // 根据传输模式启动服务器
  switch (config.transport) {
    case 'stdio':
      await startStdioServer(server);
      break;

    case 'http':
      await startHttpServer(server, { port: config.port });
      break;

    default:
      logger.error(`Unsupported transport mode: ${config.transport}`);
      process.exit(1);
  }
}

// 运行主函数
main().catch((error) => {
  logger.error('Failed to start server', {
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  process.exit(1);
});

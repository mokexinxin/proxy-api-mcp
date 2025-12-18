/**
 * 框架入口 - 导出所有公共 API
 */

// 核心类
export { McpServer } from './core/server.js';
export { ToolRegistry } from './core/registry.js';
export { ToolRouter } from './core/router.js';
export { SessionManager } from './core/session.js';

// 传输层
export { startStdioServer } from './core/transports/stdio.js';
export { startHttpServer } from './core/transports/http.js';
export type { HttpServerConfig } from './core/transports/http.js';

// 工具相关
export { SchemaValidator } from './tools/validator.js';
// export { echoTool } from './tools/examples/echo.js';

// 环境变量管理
export { env } from './config/env.js';
export type { EnvSchema } from './config/env.js';

// 类型定义
export type {
  ToolConfig,
  ToolContext,
  ToolResult,
  ToolHandler,
  ServerConfig,
  TransportMode,
  Middleware,
  Session,
} from './tools/types.js';
export { SessionStatus } from './tools/types.js';

// 错误类
export {
  McpError,
  ParseError,
  InvalidRequestError,
  MethodNotFoundError,
  InvalidParamsError,
  InternalError,
  ToolNotFoundError,
  ToolExecutionError,
  SchemaValidationError,
  SessionNotFoundError,
  SessionTimeoutError,
  ToolRegistrationError,
  ConfigurationError,
  RateLimitError,
  toMcpError,
} from './utils/errors.js';

// 日志工具
export { Logger, logger, createLogger } from './utils/logger.js';
export type { LogLevel, LogEntry } from './utils/logger.js';

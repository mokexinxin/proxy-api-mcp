/**
 * 错误定义
 */

/**
 * MCP 错误基类
 */
export class McpError extends Error {
  constructor(
    message: string,
    public code: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'McpError';
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * 转换为 JSON-RPC 错误对象
   */
  toJSON() {
    return {
      code: this.code,
      message: this.message,
      data: this.data,
    };
  }
}

/**
 * 解析错误 (-32700)
 */
export class ParseError extends McpError {
  constructor(message = 'Parse error', data?: unknown) {
    super(message, -32700, data);
    this.name = 'ParseError';
  }
}

/**
 * 无效请求 (-32600)
 */
export class InvalidRequestError extends McpError {
  constructor(message = 'Invalid request', data?: unknown) {
    super(message, -32600, data);
    this.name = 'InvalidRequestError';
  }
}

/**
 * 方法不存在 (-32601)
 */
export class MethodNotFoundError extends McpError {
  constructor(message = 'Method not found', data?: unknown) {
    super(message, -32601, data);
    this.name = 'MethodNotFoundError';
  }
}

/**
 * 无效参数 (-32602)
 */
export class InvalidParamsError extends McpError {
  constructor(message = 'Invalid params', data?: unknown) {
    super(message, -32602, data);
    this.name = 'InvalidParamsError';
  }
}

/**
 * 内部错误 (-32603)
 */
export class InternalError extends McpError {
  constructor(message = 'Internal error', data?: unknown) {
    super(message, -32603, data);
    this.name = 'InternalError';
  }
}

/**
 * 工具不存在错误 (-32000)
 */
export class ToolNotFoundError extends McpError {
  constructor(toolName: string) {
    super(`Tool not found: ${toolName}`, -32000, { toolName });
    this.name = 'ToolNotFoundError';
  }
}

/**
 * 工具执行错误 (-32001)
 */
export class ToolExecutionError extends McpError {
  constructor(toolName: string, originalError: Error) {
    super(
      `Tool execution failed: ${toolName}`,
      -32001,
      {
        toolName,
        error: originalError.message,
        stack: originalError.stack,
      }
    );
    this.name = 'ToolExecutionError';
  }
}

/**
 * Schema 验证错误 (-32002)
 */
export class SchemaValidationError extends McpError {
  constructor(message: string, errors: unknown) {
    super(message, -32002, { errors });
    this.name = 'SchemaValidationError';
  }
}

/**
 * 会话不存在错误 (-32003)
 */
export class SessionNotFoundError extends McpError {
  constructor(sessionId: string) {
    super(`Session not found: ${sessionId}`, -32003, { sessionId });
    this.name = 'SessionNotFoundError';
  }
}

/**
 * 会话超时错误 (-32004)
 */
export class SessionTimeoutError extends McpError {
  constructor(sessionId: string) {
    super(`Session timeout: ${sessionId}`, -32004, { sessionId });
    this.name = 'SessionTimeoutError';
  }
}

/**
 * 工具注册错误 (-32005)
 */
export class ToolRegistrationError extends McpError {
  constructor(message: string, data?: unknown) {
    super(message, -32005, data);
    this.name = 'ToolRegistrationError';
  }
}

/**
 * 配置错误 (-32006)
 */
export class ConfigurationError extends McpError {
  constructor(message: string, data?: unknown) {
    super(message, -32006, data);
    this.name = 'ConfigurationError';
  }
}

/**
 * 速率限制错误 (-32007)
 */
export class RateLimitError extends McpError {
  constructor(message = 'Rate limit exceeded', data?: unknown) {
    super(message, -32007, data);
    this.name = 'RateLimitError';
  }
}

/**
 * 将任意错误转换为 McpError
 */
export function toMcpError(error: unknown): McpError {
  if (error instanceof McpError) {
    return error;
  }

  if (error instanceof Error) {
    return new InternalError(error.message, {
      originalError: error.name,
      stack: error.stack,
    });
  }

  return new InternalError('Unknown error', { error });
}

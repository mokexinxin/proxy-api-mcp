/**
 * 工具类型定义
 */

/**
 * 工具处理器执行上下文
 */
export interface ToolContext {
  /** 会话 ID */
  sessionId?: string;
  /** 请求元数据 */
  metadata?: Record<string, unknown>;
  /** 工具调用的时间戳 */
  timestamp: number;
}

/**
 * 工具执行结果
 */
export interface ToolResult {
  /** 文本内容数组,用于 LLM 展示 */
  content: Array<{
    type: 'text' | 'image' | 'resource';
    text?: string;
    data?: string;
    mimeType?: string;
  }>;
  /** 结构化数据对象(可选),符合 outputSchema */
  structuredContent?: Record<string, unknown>;
  /** 是否为错误结果 */
  isError?: boolean;
}

/**
 * 工具处理器函数类型
 */
export type ToolHandler = (
  args: Record<string, unknown>,
  context: ToolContext
) => Promise<ToolResult> | ToolResult;

/**
 * 工具配置定义
 */
export interface ToolConfig {
  /** 工具唯一标识符 */
  name: string;
  /** 工具的可读标题 */
  title?: string;
  /** 工具功能描述 */
  description: string;
  /** 输入参数的 JSON Schema */
  inputSchema: Record<string, unknown>;
  /** 输出结果的 JSON Schema(可选) */
  outputSchema?: Record<string, unknown>;
  /** 工具的业务逻辑处理函数 */
  handler: ToolHandler;
}

/**
 * 传输模式类型
 */
export type TransportMode = 'stdio' | 'sse' | 'http';

/**
 * 服务配置
 */
export interface ServerConfig {
  /** 服务名称 */
  name: string;
  /** 服务版本 */
  version: string;
  /** 传输模式 */
  transport?: TransportMode;
  /** HTTP 端口(HTTP/SSE 模式) */
  port?: number;
  /** 会话超时时间(毫秒) */
  sessionTimeout?: number;
  /** 日志级别 */
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
  /** 工具配置数组 */
  tools?: ToolConfig[];
}

/**
 * 中间件函数类型
 */
export type Middleware = (
  context: ToolContext,
  next: () => Promise<ToolResult>
) => Promise<ToolResult>;

/**
 * 会话状态
 */
export enum SessionStatus {
  UNINITIALIZED = 'uninitialized',
  INITIALIZED = 'initialized',
  ACTIVE = 'active',
  TIMEOUT = 'timeout',
  CLOSED = 'closed',
}

/**
 * 会话信息
 */
export interface Session {
  /** 会话 ID */
  id: string;
  /** 会话状态 */
  status: SessionStatus;
  /** 创建时间 */
  createdAt: number;
  /** 最后活跃时间 */
  lastActiveAt: number;
  /** 会话上下文数据 */
  context: Record<string, unknown>;
}

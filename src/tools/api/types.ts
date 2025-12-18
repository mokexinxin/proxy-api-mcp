/**
 * API 工具类型定义
 */

/**
 * HTTP 请求方法
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

/**
 * 参数位置
 */
export type ParameterLocation = 'query' | 'path' | 'header' | 'body';

/**
 * 参数定义
 */
export interface ApiParameter {
  /** 参数名称 */
  name: string;
  /** 参数位置 */
  in: ParameterLocation;
  /** 参数描述 */
  description?: string;
  /** 是否必需 */
  required?: boolean;
  /** 参数类型 */
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
  /** 默认值 */
  default?: unknown;
  /** 枚举值 */
  enum?: unknown[];
  /** 数组项类型(当 type='array' 时) */
  items?: {
    type: string;
    properties?: Record<string, unknown>;
  };
  /** 对象属性(当 type='object' 时) */
  properties?: Record<string, ApiParameter>;
}

/**
 * 请求体定义
 */
export interface ApiRequestBody {
  /** 请求体描述 */
  description?: string;
  /** 是否必需 */
  required?: boolean;
  /** 内容类型 */
  contentType?: string;
  /** Schema 定义 */
  schema: Record<string, unknown>;
}

/**
 * 请求预处理上下文
 */
export interface RequestPreprocessContext {
  /** 工具名称 */
  toolName: string;
  /** 原始参数 */
  args: Record<string, unknown>;
  /** API 工具配置 */
  config: ApiToolConfig;
}

/**
 * 请求数据 - 预处理器可以修改的所有请求数据
 */
export interface RequestData {
  /** 请求 URL（可能包含路径参数占位符） */
  url: string;
  /** 查询参数 */
  query: Record<string, unknown>;
  /** 请求头 */
  headers: Record<string, string>;
  /** 请求体 */
  body?: unknown;
  /** 路径参数 */
  pathParams: Record<string, unknown>;
}

/**
 * 请求预处理器接口
 */
export interface RequestPreprocessor {
  /**
   * 预处理器名称（唯一标识）
   */
  readonly name: string;

  /**
   * 预处理请求数据
   * @param requestData - 请求数据（可修改）
   * @param context - 预处理上下文
   * @returns 处理后的请求数据或 Promise
   */
  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData | Promise<RequestData>;
}

/**
 * 响应转换配置
 */
export interface ResponseTransform {
  /** 提取数据的 JSONPath 表达式 */
  dataPath?: string;
  /** 字段映射 { 新字段名: 原字段路径 } */
  fieldMapping?: Record<string, string>;
  /** 是否展平嵌套对象 */
  flatten?: boolean;
}

/**
 * 认证配置
 */
export interface AuthConfig {
  /** 认证类型 */
  type: 'none' | 'bearer' | 'basic' | 'apikey' | 'custom';
  /** Bearer Token */
  token?: string;
  /** Basic Auth 用户名 */
  username?: string;
  /** Basic Auth 密码 */
  password?: string;
  /** API Key 名称 */
  apiKeyName?: string;
  /** API Key 值 */
  apiKeyValue?: string;
  /** API Key 位置 */
  apiKeyIn?: 'header' | 'query';
  /** 自定义请求头 */
  customHeaders?: Record<string, string>;
}

/**
 * API 工具配置定义
 */
export interface ApiToolConfig {
  /** 工具唯一标识 */
  name: string;
  /** 工具标题 */
  title?: string;
  /** 工具描述 */
  description: string;
  /** HTTP 方法 */
  method: HttpMethod;
  /** API 基础 URL */
  baseUrl: string;
  /** API 路径(可包含路径参数,如 /users/{userId}) */
  path: string;
  /** 参数定义列表 */
  parameters?: ApiParameter[];
  /** 请求体定义 */
  requestBody?: ApiRequestBody;
  /** 默认请求头 */
  headers?: Record<string, string>;
  /** 认证配置 */
  auth?: AuthConfig;
  /** 预处理器名称 - 指定使用哪个预处理器 */
  preprocessor?: string;
  /** 响应转换配置 */
  responseTransform?: ResponseTransform;
  /** 超时时间(毫秒) */
  timeout?: number;
  /** 是否启用 */
  enabled?: boolean;
}

/**
 * API 工具配置文件格式
 */
export interface ApiToolsConfigFile {
  /** 配置文件版本 */
  version: string;
  /** 全局配置 */
  globals?: {
    baseUrl?: string;
    timeout?: number;
    headers?: Record<string, string>;
    auth?: AuthConfig;
  };
  /** API 工具列表 */
  tools: ApiToolConfig[];
}

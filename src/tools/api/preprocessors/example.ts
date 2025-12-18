/**
 * 示例预处理器
 * 演示如何创建自定义预处理器
 */

import { 
  type RequestPreprocessor, 
  type RequestData, 
  type RequestPreprocessContext 
} from '../types.js';
import { logger } from '../../../utils/logger.js';

/**
 * 添加时间戳预处理器
 * 在所有请求中添加时间戳查询参数和请求头
 */
export class AddTimestampPreprocessor implements RequestPreprocessor {
  readonly name = 'add_timestamp';

  preprocess(
    requestData: RequestData,
    _context: RequestPreprocessContext
  ): RequestData {
    const timestamp = Date.now().toString();

    // 添加时间戳到查询参数
    requestData.query.timestamp = timestamp;

    // 添加时间戳到请求头
    requestData.headers['X-Request-Time'] = timestamp;

    logger.debug(`Added timestamp ${timestamp} to request`);

    return requestData;
  }
}

/**
 * 认证令牌预处理器
 * 从环境变量或配置中读取令牌并添加到请求头
 */
export class AuthTokenPreprocessor implements RequestPreprocessor {
  readonly name = 'auth_token';

  constructor(private token?: string) {
    // 如果没有提供 token，尝试从环境变量读取
    this.token = token || process.env.API_AUTH_TOKEN;
  }

  preprocess(
    requestData: RequestData,
    _context: RequestPreprocessContext
  ): RequestData {
    if (this.token) {
      requestData.headers['Authorization'] = `Bearer ${this.token}`;
      logger.debug('Added auth token to request headers');
    } else {
      logger.warn('Auth token preprocessor: No token available');
    }

    return requestData;
  }
}

/**
 * URL 参数编码预处理器
 * 对URL中的路径参数进行特殊编码处理
 */
export class UrlEncodePreprocessor implements RequestPreprocessor {
  readonly name = 'url_encode';

  preprocess(
    requestData: RequestData,
    _context: RequestPreprocessContext
  ): RequestData {
    // 对路径参数进行 URL 编码
    for (const [key, value] of Object.entries(requestData.pathParams)) {
      if (typeof value === 'string') {
        requestData.pathParams[key] = encodeURIComponent(value);
      }
    }

    // 对查询参数中的字符串值进行编码
    for (const [key, value] of Object.entries(requestData.query)) {
      if (typeof value === 'string') {
        requestData.query[key] = encodeURIComponent(value);
      }
    }

    logger.debug('Applied URL encoding to path and query parameters');

    return requestData;
  }
}

/**
 * 请求日志预处理器
 * 记录详细的请求信息用于调试
 */
export class RequestLoggerPreprocessor implements RequestPreprocessor {
  readonly name = 'request_logger';

  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData {
    logger.info('Request preprocessing:', {
      tool: context.toolName,
      url: requestData.url,
      query: requestData.query,
      headers: requestData.headers,
      pathParams: requestData.pathParams,
      hasBody: !!requestData.body,
      args: context.args,
    });

    return requestData;
  }
}

/**
 * 动态基础URL预处理器
 * 根据环境或参数动态修改URL
 */
export class DynamicBaseUrlPreprocessor implements RequestPreprocessor {
  readonly name = 'dynamic_base_url';

  constructor(private urlMapping: Record<string, string>) {}

  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData {
    // 从参数中获取环境标识
    const env = context.args.environment as string | undefined;

    if (env && this.urlMapping[env]) {
      // 修改URL（这里假设URL是相对路径，实际使用时需要配合baseUrl）
      logger.debug(`Switching to ${env} environment: ${this.urlMapping[env]}`);
      // 这里可以修改 baseUrl，但由于 RequestData 中没有 baseUrl
      // 实际应用中可能需要在配置中处理或添加额外字段
    }

    return requestData;
  }
}

/**
 * 异步预处理器示例
 * 演示如何执行异步操作（如从数据库获取令牌）
 */
export class AsyncTokenFetcherPreprocessor implements RequestPreprocessor {
  readonly name = 'async_token_fetcher';

  async preprocess(
    requestData: RequestData,
    _context: RequestPreprocessContext
  ): Promise<RequestData> {
    // 模拟异步获取令牌
    const token = await this.fetchTokenAsync();

    if (token) {
      requestData.headers['X-Dynamic-Token'] = token;
      logger.debug('Added dynamically fetched token to request');
    }

    return requestData;
  }

  private async fetchTokenAsync(): Promise<string | null> {
    // 模拟异步操作
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(`dynamic-token-${Date.now()}`);
      }, 10);
    });
  }
}

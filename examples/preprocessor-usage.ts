/**
 * 预处理器完整使用示例
 * 演示如何在实际项目中使用预处理器功能
 */

import { 
  PreprocessorRegistry,
  type RequestPreprocessor,
  type RequestData,
  type RequestPreprocessContext,
} from '../src/tools/api/index.js';
import { logger } from '../src/utils/logger.js';

// ========================================
// 1. 定义自定义预处理器
// ========================================

/**
 * 示例：添加API签名
 */
class ApiSignaturePreprocessor implements RequestPreprocessor {
  readonly name = 'api_signature';

  constructor(private secretKey: string) {}

  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData {
    // 生成签名
    const timestamp = Date.now().toString();
    const signature = this.generateSignature(
      requestData.url,
      timestamp,
      this.secretKey
    );

    // 添加签名到请求头
    requestData.headers['X-Timestamp'] = timestamp;
    requestData.headers['X-Signature'] = signature;

    logger.debug(`Added signature for tool: ${context.toolName}`);
    return requestData;
  }

  private generateSignature(url: string, timestamp: string, secret: string): string {
    // 简化的签名算法（实际应使用HMAC-SHA256等）
    const data = `${url}${timestamp}${secret}`;
    return Buffer.from(data).toString('base64');
  }
}

/**
 * 示例：请求限流预处理器
 */
class RateLimitPreprocessor implements RequestPreprocessor {
  readonly name = 'rate_limit';
  private lastRequestTime = 0;
  private minInterval = 1000; // 最小间隔1秒

  async preprocess(
    requestData: RequestData,
    _context: RequestPreprocessContext
  ): Promise<RequestData> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;

    if (timeSinceLastRequest < this.minInterval) {
      const waitTime = this.minInterval - timeSinceLastRequest;
      logger.debug(`Rate limiting: waiting ${waitTime}ms`);
      await this.sleep(waitTime);
    }

    this.lastRequestTime = Date.now();
    return requestData;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * 示例：环境切换预处理器
 */
class EnvironmentSwitchPreprocessor implements RequestPreprocessor {
  readonly name = 'env_switch';

  constructor(private currentEnv: string) {}

  preprocess(
    requestData: RequestData,
    _context: RequestPreprocessContext
  ): RequestData {
    // 添加环境标识到请求头
    requestData.headers['X-Environment'] = this.currentEnv;

    // 可以根据环境修改某些参数
    if (this.currentEnv === 'development') {
      requestData.query.debug = 'true';
    }

    return requestData;
  }
}

/**
 * 示例：请求重试预处理器（添加重试标识）
 */
class RetryablePreprocessor implements RequestPreprocessor {
  readonly name = 'retryable';

  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData {
    // 添加重试标识
    requestData.headers['X-Retryable'] = 'true';
    requestData.headers['X-Max-Retries'] = '3';
    
    // 从上下文中获取重试次数（如果存在）
    const retryCount = (context.args.retryCount as number) || 0;
    if (retryCount > 0) {
      requestData.headers['X-Retry-Count'] = retryCount.toString();
    }

    return requestData;
  }
}

// ========================================
// 2. 注册预处理器
// ========================================

export function setupPreprocessors(): void {
  logger.info('Setting up API preprocessors...');

  // 注册自定义预处理器
  PreprocessorRegistry.register(
    new ApiSignaturePreprocessor(process.env.API_SECRET_KEY || 'default-secret')
  );

  PreprocessorRegistry.register(new RateLimitPreprocessor());

  PreprocessorRegistry.register(
    new EnvironmentSwitchPreprocessor(
      process.env.NODE_ENV || 'development'
    )
  );

  PreprocessorRegistry.register(new RetryablePreprocessor());

  // 也可以注册内置的示例预处理器
  // import { 
  //   AddTimestampPreprocessor, 
  //   AuthTokenPreprocessor,
  //   RequestLoggerPreprocessor 
  // } from './tools/api/preprocessors/example.js';
  // 
  // PreprocessorRegistry.registerMany([
  //   new AddTimestampPreprocessor(),
  //   new AuthTokenPreprocessor(process.env.API_TOKEN),
  //   new RequestLoggerPreprocessor(),
  // ]);

  logger.info(`Registered ${PreprocessorRegistry.getAll().length} preprocessors`);
  logger.debug('Available preprocessors:', { preprocessors: PreprocessorRegistry.getAll() });
}

// ========================================
// 3. 使用示例
// ========================================

export function exampleUsage(): void {
  // 设置预处理器
  setupPreprocessors();

  // 加载API工具配置（配置文件中指定了preprocessor字段）
  // const tools = await ApiToolLoader.loadFromFile('./api-tools.json');

  // logger.info(`Loaded ${tools.length} API tools with preprocessor support`);

  // 现在当调用这些API工具时，会自动应用配置的预处理器
  // 例如，如果配置文件中某个工具指定了 "preprocessor": "api_signature"
  // 那么在发送请求前会自动调用 ApiSignaturePreprocessor
}

// ========================================
// 4. 动态预处理器示例
// ========================================

/**
 * 根据配置动态创建预处理器
 */
export function createDynamicPreprocessor(
  name: string,
  config: Record<string, unknown>
): RequestPreprocessor {
  return {
    name,
    preprocess(
      requestData: RequestData,
      _context: RequestPreprocessContext
    ): RequestData {
      // 根据配置动态添加请求头
      if (config.headers && typeof config.headers === 'object') {
        Object.assign(requestData.headers, config.headers);
      }

      // 根据配置动态添加查询参数
      if (config.queryParams && typeof config.queryParams === 'object') {
        Object.assign(requestData.query, config.queryParams);
      }

      return requestData;
    },
  };
}

// 使用动态预处理器
export function setupDynamicPreprocessor(): void {
  const dynamicPreprocessor = createDynamicPreprocessor('dynamic', {
    headers: {
      'X-Client': 'MCP-Client',
      'X-Version': '1.0',
    },
    queryParams: {
      source: 'mcp',
    },
  });

  PreprocessorRegistry.register(dynamicPreprocessor);
}

// ========================================
// 5. 预处理器组合示例
// ========================================

/**
 * 组合多个预处理器的功能
 */
class CompositePreprocessor implements RequestPreprocessor {
  readonly name = 'composite';

  constructor(private preprocessors: RequestPreprocessor[]) {}

  async preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): Promise<RequestData> {
    let result = requestData;

    // 依次执行所有预处理器
    for (const preprocessor of this.preprocessors) {
      result = await preprocessor.preprocess(result, context);
    }

    return result;
  }
}

// 使用示例
export function setupCompositePreprocessor(): void {
  const composite = new CompositePreprocessor([
    new ApiSignaturePreprocessor('secret'),
    new RateLimitPreprocessor(),
    new RetryablePreprocessor(),
  ]);

  PreprocessorRegistry.register(composite);
}

/**
 * API 请求执行器
 */

import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import { type ApiToolConfig, type AuthConfig, type RequestData, type RequestPreprocessContext } from './types.js';
import { PreprocessorRegistry } from './preprocessor.js';
import { logger } from '../../utils/logger.js';

/**
 * API 执行器类
 */
export class ApiExecutor {
  private axiosInstance: AxiosInstance;

  constructor(private config: ApiToolConfig) {
    // 创建 Axios 实例
    this.axiosInstance = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    });

    // 应用认证配置
    this.applyAuth(config.auth);
  }

  /**
   * 应用认证配置
   */
  private applyAuth(auth?: AuthConfig): void {
    if (!auth || auth.type === 'none') {
      return;
    }

    switch (auth.type) {
      case 'bearer':
        if (auth.token) {
          this.axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${auth.token}`;
        }
        break;

      case 'basic':
        if (auth.username && auth.password) {
          const credentials = Buffer.from(`${auth.username}:${auth.password}`).toString('base64');
          this.axiosInstance.defaults.headers.common['Authorization'] = `Basic ${credentials}`;
        }
        break;

      case 'apikey':
        if (auth.apiKeyName && auth.apiKeyValue) {
          if (auth.apiKeyIn === 'header') {
            this.axiosInstance.defaults.headers.common[auth.apiKeyName] = auth.apiKeyValue;
          }
          // query 方式的 API Key 在请求时处理
        }
        break;

      case 'custom':
        if (auth.customHeaders) {
          Object.assign(this.axiosInstance.defaults.headers.common, auth.customHeaders);
        }
        break;
    }
  }

  /**
   * 执行 API 请求
   */
  async execute(args: Record<string, unknown>): Promise<unknown> {
    try {
      // 构建初始请求数据
      const requestData = this.buildRequestData(args);

      // 应用预处理器（如果配置了）
      const processedData = await this.applyPreprocessor(requestData, args);

      // 构建最终的 Axios 请求配置
      const requestConfig = this.buildAxiosConfig(processedData);

      logger.debug(`Executing API request: ${this.config.method} ${this.config.path}`, {
        config: requestConfig,
      });

      // 发送请求
      const response = await this.axiosInstance.request(requestConfig);

      // 转换响应数据
      const transformedData = this.transformResponse(response);

      logger.debug('API request successful', {
        status: response.status,
        dataSize: JSON.stringify(transformedData).length,
      });

      return transformedData;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const axiosError = error;
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        const errorMessage = axiosError.response?.data?.message || axiosError.message;
        const statusCode = axiosError.response?.status || 500;
        
        logger.error('API request failed', {
          url: axiosError.config?.url,
          method: axiosError.config?.method,
          status: statusCode,
          message: errorMessage,
        });

        throw new Error(
          `API request failed [${statusCode}]: ${errorMessage}`
        );
      }
      throw error;
    }
  }

  /**
   * 构建请求数据（预处理前）
   */
  private buildRequestData(args: Record<string, unknown>): RequestData {
    const requestData: RequestData = {
      url: this.config.path,
      query: {},
      headers: this.config.headers ? { ...this.config.headers } : {},
      pathParams: {},
    };

    // 处理参数
    if (this.config.parameters) {
      for (const param of this.config.parameters) {
        const value = args[param.name] ?? param.default;

        if (value === undefined && param.required) {
          throw new Error(`Required parameter missing: ${param.name}`);
        }

        if (value === undefined) {
          continue;
        }

        switch (param.in) {
          case 'query':
            requestData.query[param.name] = value;
            break;
          case 'path':
            requestData.pathParams[param.name] = value;
            break;
          case 'header':
            // eslint-disable-next-line @typescript-eslint/no-base-to-string
            requestData.headers[param.name] = String(value);
            break;
        }
      }
    }

    // 处理请求体
    if (this.config.requestBody && ['POST', 'PUT', 'PATCH'].includes(this.config.method)) {
      requestData.body = this.extractRequestBody(args);
    }

    return requestData;
  }

  /**
   * 应用预处理器
   */
  private async applyPreprocessor(
    requestData: RequestData,
    args: Record<string, unknown>
  ): Promise<RequestData> {
    // 如果没有配置预处理器，直接返回
    if (!this.config.preprocessor) {
      return requestData;
    }

    // 获取预处理器
    const preprocessor = PreprocessorRegistry.get(this.config.preprocessor);
    if (!preprocessor) {
      logger.warn(
        `Preprocessor '${this.config.preprocessor}' not found for tool '${this.config.name}', skipping preprocessing`
      );
      return requestData;
    }

    // 准备上下文
    const context: RequestPreprocessContext = {
      toolName: this.config.name,
      args,
      config: this.config,
    };

    logger.debug(`Applying preprocessor '${preprocessor.name}' to tool '${this.config.name}'`);

    try {
      // 执行预处理
      const processedData = await preprocessor.preprocess(requestData, context);
      logger.debug(`Preprocessor '${preprocessor.name}' applied successfully`);
      return processedData;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(`Preprocessor '${preprocessor.name}' failed`, { error: errorMessage });
      throw new Error(`Preprocessing failed: ${errorMessage}`);
    }
  }

  /**
   * 构建 Axios 请求配置（从预处理后的数据）
   */
  private buildAxiosConfig(requestData: RequestData): AxiosRequestConfig {
    const config: AxiosRequestConfig = {
      method: this.config.method,
      url: requestData.url,
    };

    // 应用查询参数
    if (Object.keys(requestData.query).length > 0) {
      config.params = requestData.query;
    }

    // 应用路径参数
    if (Object.keys(requestData.pathParams).length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      config.url = this.replacePathParameters(config.url!, requestData.pathParams);
    }

    // 应用请求头参数
    if (Object.keys(requestData.headers).length > 0) {
      config.headers = { ...config.headers, ...requestData.headers } as Record<string, string>;
    }

    // 处理 API Key (query 方式)
    if (this.config.auth?.type === 'apikey' && 
        this.config.auth.apiKeyIn === 'query' &&
        this.config.auth.apiKeyName && 
        this.config.auth.apiKeyValue) {
      config.params = {
        ...config.params,
        [this.config.auth.apiKeyName]: this.config.auth.apiKeyValue,
      };
    }

    // 处理请求体
    if (requestData.body !== undefined) {
      config.data = requestData.body;

      // 设置 Content-Type
      if (this.config.requestBody?.contentType) {
        config.headers = {
          ...config.headers,
          'Content-Type': this.config.requestBody.contentType,
        };
      }
    }

    return config;
  }

  /**
   * 替换路径参数
   */
  private replacePathParameters(path: string, params: Record<string, unknown>): string {
    let result = path;
    for (const [key, value] of Object.entries(params)) {
      result = result.replace(`{${key}}`, String(value));
    }
    return result;
  }

  /**
   * 提取请求体数据
   */
  private extractRequestBody(args: Record<string, unknown>): unknown {
    if (!this.config.requestBody) {
      return undefined;
    }

    // 如果 requestBody schema 是 object 类型,从 args 中提取对应字段
    const schema = this.config.requestBody.schema;
    if (schema.type === 'object' && schema.properties) {
      const bodyData: Record<string, unknown> = {};
      const properties = schema.properties as Record<string, unknown>;
      
      for (const key of Object.keys(properties)) {
        if (args[key] !== undefined) {
          bodyData[key] = args[key];
        }
      }
      
      return bodyData;
    }

    // 否则,查找名为 'body' 的参数
    return args.body;
  }

  /**
   * 转换响应数据
   */
  private transformResponse(response: AxiosResponse): unknown {
    let data = response.data;

    const transform = this.config.responseTransform;
    if (!transform) {
      return data;
    }

    // 提取指定路径的数据
    if (transform.dataPath) {
      data = this.extractDataByPath(data, transform.dataPath);
    }

    // 字段映射
    if (transform.fieldMapping && typeof data === 'object' && data !== null) {
      data = this.applyFieldMapping(data, transform.fieldMapping);
    }

    // 展平对象
    if (transform.flatten && typeof data === 'object' && data !== null) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      data = this.flattenObject(data);
    }

    return data;
  }

  /**
   * 根据路径提取数据
   */
  private extractDataByPath(data: unknown, path: string): unknown {
    const parts = path.split('.');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let current: any = data;

    for (const part of parts) {
      if (current === null || current === undefined) {
        return undefined;
      }
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      current = current[part];
    }

    return current;
  }

  /**
   * 应用字段映射
   */
  private applyFieldMapping(
    data: unknown,
    mapping: Record<string, string>
  ): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const [newKey, oldPath] of Object.entries(mapping)) {
      result[newKey] = this.extractDataByPath(data, oldPath);
    }

    return result;
  }

  /**
   * 展平嵌套对象
   */
  private flattenObject(
    obj: Record<string, unknown>,
    prefix = '',
    result: Record<string, unknown> = {}
  ): Record<string, unknown> {
    for (const [key, value] of Object.entries(obj)) {
      const newKey = prefix ? `${prefix}_${key}` : key;

      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        this.flattenObject(value as Record<string, unknown>, newKey, result);
      } else {
        result[newKey] = value;
      }
    }

    return result;
  }
}

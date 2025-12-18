# API 请求预处理器使用指南

## 概述

预处理器允许你在发送 API 请求之前对请求数据进行自定义处理。你可以修改 URL、查询参数、请求头、请求体等任何请求相关的数据。

## 功能特性

- ✅ 修改请求的所有数据（URL、query、headers、body、pathParams）
- ✅ 支持同步和异步预处理
- ✅ 在 JSON 配置文件中指定使用哪个预处理器
- ✅ 全局注册和管理预处理器
- ✅ 链式处理（可以组合多个预处理逻辑）

## 快速开始

### 1. 创建自定义预处理器

预处理器需要实现 `RequestPreprocessor` 接口:

```typescript
import { 
  type RequestPreprocessor, 
  type RequestData, 
  type RequestPreprocessContext 
} from './tools/api/types.js';

export class MyCustomPreprocessor implements RequestPreprocessor {
  // 预处理器的唯一名称
  readonly name = 'my_custom_preprocessor';

  // 预处理方法
  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData {
    // 修改请求数据
    requestData.headers['X-Custom-Header'] = 'custom-value';
    requestData.query.customParam = 'custom-value';
    
    return requestData;
  }
}
```

### 2. 注册预处理器

在应用启动时注册预处理器:

```typescript
import { PreprocessorRegistry } from './tools/api/preprocessor.js';
import { MyCustomPreprocessor } from './my-preprocessor.js';

// 注册单个预处理器
PreprocessorRegistry.register(new MyCustomPreprocessor());

// 或批量注册
PreprocessorRegistry.registerMany([
  new MyCustomPreprocessor(),
  new AnotherPreprocessor(),
]);
```

### 3. 在 API 配置中使用

在 `api-tools.json` 中指定预处理器:

```json
{
  "version": "1.0",
  "tools": [
    {
      "name": "my_api",
      "description": "My API with preprocessing",
      "method": "GET",
      "baseUrl": "https://api.example.com",
      "path": "/data",
      "preprocessor": "my_custom_preprocessor",
      "enabled": true
    }
  ]
}
```

## RequestData 结构

预处理器可以修改的请求数据结构:

```typescript
interface RequestData {
  url: string;                          // 请求 URL（可能包含路径参数占位符）
  query: Record<string, unknown>;       // 查询参数
  headers: Record<string, string>;      // 请求头
  body?: unknown;                       // 请求体
  pathParams: Record<string, unknown>;  // 路径参数
}
```

## RequestPreprocessContext 结构

预处理上下文包含以下信息:

```typescript
interface RequestPreprocessContext {
  toolName: string;              // 工具名称
  args: Record<string, unknown>; // 用户传入的原始参数
  config: ApiToolConfig;         // API 工具配置
}
```

## 内置预处理器示例

### 1. 添加时间戳

```typescript
export class AddTimestampPreprocessor implements RequestPreprocessor {
  readonly name = 'add_timestamp';

  preprocess(requestData: RequestData): RequestData {
    const timestamp = Date.now().toString();
    requestData.query.timestamp = timestamp;
    requestData.headers['X-Request-Time'] = timestamp;
    return requestData;
  }
}
```

### 2. 认证令牌

```typescript
export class AuthTokenPreprocessor implements RequestPreprocessor {
  readonly name = 'auth_token';

  constructor(private token?: string) {
    this.token = token || process.env.API_AUTH_TOKEN;
  }

  preprocess(requestData: RequestData): RequestData {
    if (this.token) {
      requestData.headers['Authorization'] = `Bearer ${this.token}`;
    }
    return requestData;
  }
}
```

### 3. URL 编码

```typescript
export class UrlEncodePreprocessor implements RequestPreprocessor {
  readonly name = 'url_encode';

  preprocess(requestData: RequestData): RequestData {
    // 编码路径参数
    for (const [key, value] of Object.entries(requestData.pathParams)) {
      if (typeof value === 'string') {
        requestData.pathParams[key] = encodeURIComponent(value);
      }
    }
    return requestData;
  }
}
```

### 4. 请求日志

```typescript
export class RequestLoggerPreprocessor implements RequestPreprocessor {
  readonly name = 'request_logger';

  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData {
    console.log('Request:', {
      tool: context.toolName,
      url: requestData.url,
      query: requestData.query,
      headers: requestData.headers,
    });
    return requestData;
  }
}
```

### 5. 异步预处理器

```typescript
export class AsyncTokenFetcherPreprocessor implements RequestPreprocessor {
  readonly name = 'async_token_fetcher';

  async preprocess(requestData: RequestData): Promise<RequestData> {
    // 异步获取令牌
    const token = await this.fetchTokenFromDatabase();
    
    if (token) {
      requestData.headers['X-Dynamic-Token'] = token;
    }
    
    return requestData;
  }

  private async fetchTokenFromDatabase(): Promise<string> {
    // 实现异步逻辑
    return 'fetched-token';
  }
}
```

## 高级用法

### 条件处理

根据上下文条件执行不同的预处理逻辑:

```typescript
export class ConditionalPreprocessor implements RequestPreprocessor {
  readonly name = 'conditional';

  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData {
    // 根据工具名称执行不同逻辑
    if (context.toolName.startsWith('admin_')) {
      requestData.headers['X-Admin-Request'] = 'true';
    }
    
    // 根据参数执行不同逻辑
    if (context.args.debug === true) {
      requestData.query.debug = '1';
    }
    
    return requestData;
  }
}
```

### 修改请求体

```typescript
export class BodyTransformPreprocessor implements RequestPreprocessor {
  readonly name = 'body_transform';

  preprocess(requestData: RequestData): RequestData {
    if (requestData.body && typeof requestData.body === 'object') {
      // 添加公共字段
      requestData.body = {
        ...requestData.body,
        requestId: crypto.randomUUID(),
        timestamp: Date.now(),
      };
    }
    return requestData;
  }
}
```

### 参数验证和转换

```typescript
export class ParameterValidatorPreprocessor implements RequestPreprocessor {
  readonly name = 'param_validator';

  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData {
    // 验证必需参数
    if (!requestData.query.apiKey) {
      throw new Error('API key is required');
    }
    
    // 转换参数格式
    if (requestData.query.date) {
      const date = new Date(requestData.query.date as string);
      requestData.query.date = date.toISOString();
    }
    
    return requestData;
  }
}
```

## 使用示例

### 完整示例

```typescript
// 1. 定义预处理器
import { 
  type RequestPreprocessor, 
  type RequestData, 
  type RequestPreprocessContext 
} from './tools/api/types.js';

export class CustomAuthPreprocessor implements RequestPreprocessor {
  readonly name = 'custom_auth';

  constructor(private apiKey: string) {}

  preprocess(requestData: RequestData): RequestData {
    // 添加 API Key 到请求头
    requestData.headers['X-API-Key'] = this.apiKey;
    
    // 添加签名
    const signature = this.generateSignature(requestData);
    requestData.headers['X-Signature'] = signature;
    
    return requestData;
  }

  private generateSignature(requestData: RequestData): string {
    // 生成签名逻辑
    return 'signature';
  }
}

// 2. 注册预处理器
import { PreprocessorRegistry } from './tools/api/preprocessor.js';

PreprocessorRegistry.register(
  new CustomAuthPreprocessor(process.env.API_KEY!)
);

// 3. 在配置文件中使用
// api-tools.json
{
  "version": "1.0",
  "tools": [
    {
      "name": "secure_api",
      "description": "Secure API with custom auth",
      "method": "POST",
      "baseUrl": "https://secure-api.example.com",
      "path": "/data",
      "preprocessor": "custom_auth",
      "requestBody": {
        "required": true,
        "schema": {
          "type": "object",
          "properties": {
            "data": { "type": "string" }
          }
        }
      }
    }
  ]
}
```

## 注意事项

1. **预处理器名称必须唯一** - 注册时使用相同名称会覆盖之前的预处理器
2. **在加载 API 配置前注册** - 确保在加载 `api-tools.json` 之前注册所有需要的预处理器
3. **错误处理** - 预处理器抛出的异常会导致整个请求失败
4. **性能考虑** - 避免在预处理器中执行耗时操作，特别是同步预处理器
5. **不要修改 context** - context 是只读的，只修改 requestData

## API 参考

### PreprocessorRegistry

```typescript
class PreprocessorRegistry {
  // 注册预处理器
  static register(preprocessor: RequestPreprocessor): void;
  
  // 批量注册
  static registerMany(preprocessors: RequestPreprocessor[]): void;
  
  // 获取预处理器
  static get(name: string): RequestPreprocessor | undefined;
  
  // 检查是否存在
  static has(name: string): boolean;
  
  // 注销预处理器
  static unregister(name: string): boolean;
  
  // 获取所有已注册的名称
  static getAll(): string[];
  
  // 清空所有预处理器
  static clear(): void;
}
```

## 故障排查

### 预处理器未生效

1. 检查预处理器是否已注册
2. 检查配置文件中的 `preprocessor` 字段名称是否正确
3. 查看日志输出，确认预处理器是否被调用

### 请求失败

1. 检查预处理器是否抛出异常
2. 验证修改后的请求数据是否有效
3. 使用 `request_logger` 预处理器查看实际请求数据

## 最佳实践

1. **单一职责** - 每个预处理器只做一件事
2. **可配置** - 通过构造函数参数使预处理器可配置
3. **日志记录** - 在关键步骤添加日志，便于调试
4. **错误处理** - 适当处理异常，提供清晰的错误信息
5. **测试** - 为预处理器编写单元测试

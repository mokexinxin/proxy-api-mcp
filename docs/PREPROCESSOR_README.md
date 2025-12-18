# API 请求预处理器

## 概述

预处理器功能允许你在 API 请求发送前对请求数据进行自定义处理，包括修改 URL、查询参数、请求头、请求体等。

## 快速使用

### 1. 创建预处理器

```typescript
import { type RequestPreprocessor, type RequestData } from './tools/api';

export class MyPreprocessor implements RequestPreprocessor {
  readonly name = 'my_preprocessor';

  preprocess(requestData: RequestData): RequestData {
    // 修改请求数据
    requestData.headers['X-Custom'] = 'value';
    return requestData;
  }
}
```

### 2. 注册预处理器

```typescript
import { PreprocessorRegistry } from './tools/api';

PreprocessorRegistry.register(new MyPreprocessor());
```

### 3. 在配置中使用

在 `api-tools.json` 中添加 `preprocessor` 字段:

```json
{
  "name": "my_api",
  "method": "GET",
  "baseUrl": "https://api.example.com",
  "path": "/data",
  "preprocessor": "my_preprocessor",
  "enabled": true
}
```

## 内置预处理器

项目提供了以下内置预处理器示例:

- **add_timestamp** - 添加时间戳到查询参数和请求头
- **auth_token** - 添加认证令牌到请求头
- **url_encode** - 对 URL 参数进行编码
- **request_logger** - 记录请求详细信息

## 可修改的请求数据

```typescript
interface RequestData {
  url: string;                          // 请求 URL
  query: Record<string, unknown>;       // 查询参数
  headers: Record<string, string>;      // 请求头
  body?: unknown;                       // 请求体
  pathParams: Record<string, unknown>;  // 路径参数
}
```

## 示例场景

### 添加认证信息

```typescript
export class AuthPreprocessor implements RequestPreprocessor {
  readonly name = 'auth';

  preprocess(requestData: RequestData): RequestData {
    requestData.headers['Authorization'] = `Bearer ${process.env.API_TOKEN}`;
    return requestData;
  }
}
```

### 添加公共参数

```typescript
export class CommonParamsPreprocessor implements RequestPreprocessor {
  readonly name = 'common_params';

  preprocess(requestData: RequestData): RequestData {
    requestData.query.appId = 'my-app';
    requestData.query.version = '1.0';
    return requestData;
  }
}
```

### 请求签名

```typescript
export class SignaturePreprocessor implements RequestPreprocessor {
  readonly name = 'signature';

  preprocess(requestData: RequestData): RequestData {
    const signature = this.generateSignature(requestData);
    requestData.headers['X-Signature'] = signature;
    return requestData;
  }

  private generateSignature(data: RequestData): string {
    // 实现签名逻辑
    return 'signature';
  }
}
```

## 异步预处理

支持异步预处理器:

```typescript
export class AsyncPreprocessor implements RequestPreprocessor {
  readonly name = 'async_example';

  async preprocess(requestData: RequestData): Promise<RequestData> {
    const token = await this.fetchToken();
    requestData.headers['X-Token'] = token;
    return requestData;
  }

  private async fetchToken(): Promise<string> {
    // 异步获取令牌
    return 'token';
  }
}
```

## 更多信息

详细文档请参考 [PREPROCESSOR_GUIDE.md](./PREPROCESSOR_GUIDE.md)

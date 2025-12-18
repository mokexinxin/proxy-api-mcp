# API 工具架构指南

## 概述

这是一个基于 JSON 配置的 API 调用工具架构,可以通过简单的 JSON 配置文件自动生成 MCP 工具,无需编写代码即可调用各种 RESTful API。

## 架构组成

### 1. 核心模块

```
src/tools/api/
├── types.ts       # API 工具类型定义
├── builder.ts     # API 工具构建器
├── executor.ts    # API 请求执行器
├── loader.ts      # API 工具加载器
└── index.ts       # 模块导出
```

### 2. 主要组件

#### ApiToolConfig (类型定义)
定义 API 工具的配置结构,包括:
- 基本信息:name, title, description
- HTTP 配置:method, baseUrl, path
- 参数定义:parameters (query, path, header, body)
- 请求体:requestBody
- 认证:auth (bearer, basic, apikey, custom)
- 响应转换:responseTransform
- 其他:headers, timeout, enabled

#### ApiToolBuilder (工具构建器)
负责从 API 配置生成 MCP 工具:
- `build()` - 构建单个工具
- `buildBatch()` - 批量构建工具
- `validate()` - 验证配置有效性
- `buildInputSchema()` - 自动生成 JSON Schema

#### ApiExecutor (请求执行器)
负责执行实际的 HTTP 请求:
- 支持所有 HTTP 方法 (GET, POST, PUT, DELETE, PATCH 等)
- 处理路径参数、查询参数、请求头
- 支持多种认证方式
- 响应数据转换

#### ApiToolLoader (工具加载器)
负责从配置文件加载工具:
- `loadFromFile()` - 从单个文件加载
- `loadFromFiles()` - 从多个文件加载
- `loadFromDirectory()` - 从目录加载所有 JSON 文件
- `watch()` - 监听文件变化自动重载

## 配置文件格式

### 基本结构

```json
{
  "version": "1.0",
  "globals": {
    "baseUrl": "https://api.example.com",
    "timeout": 30000,
    "headers": {
      "User-Agent": "MyApp/1.0"
    },
    "auth": {
      "type": "bearer",
      "token": "your-token-here"
    }
  },
  "tools": [
    {
      "name": "tool_name",
      "title": "Tool Title",
      "description": "Tool description",
      "method": "GET",
      "baseUrl": "https://api.example.com",
      "path": "/endpoint",
      "parameters": [],
      "enabled": true
    }
  ]
}
```

### 参数定义

#### 路径参数 (Path Parameter)

```json
{
  "name": "userId",
  "in": "path",
  "description": "User ID",
  "required": true,
  "type": "integer"
}
```

路径模板: `/users/{userId}`

#### 查询参数 (Query Parameter)

```json
{
  "name": "limit",
  "in": "query",
  "description": "Number of results",
  "required": false,
  "type": "integer",
  "default": 10
}
```

#### 请求头参数 (Header Parameter)

```json
{
  "name": "X-Custom-Header",
  "in": "header",
  "description": "Custom header",
  "required": false,
  "type": "string"
}
```

### 请求体定义

```json
{
  "requestBody": {
    "description": "Request body data",
    "required": true,
    "contentType": "application/json",
    "schema": {
      "type": "object",
      "properties": {
        "title": {
          "type": "string",
          "description": "Title"
        },
        "content": {
          "type": "string",
          "description": "Content"
        }
      },
      "required": ["title", "content"]
    }
  }
}
```

### 认证配置

#### Bearer Token

```json
{
  "auth": {
    "type": "bearer",
    "token": "your-bearer-token"
  }
}
```

#### Basic Auth

```json
{
  "auth": {
    "type": "basic",
    "username": "user",
    "password": "pass"
  }
}
```

#### API Key (Header)

```json
{
  "auth": {
    "type": "apikey",
    "apiKeyName": "X-API-Key",
    "apiKeyValue": "your-api-key",
    "apiKeyIn": "header"
  }
}
```

#### API Key (Query)

```json
{
  "auth": {
    "type": "apikey",
    "apiKeyName": "api_key",
    "apiKeyValue": "your-api-key",
    "apiKeyIn": "query"
  }
}
```

#### Custom Headers

```json
{
  "auth": {
    "type": "custom",
    "customHeaders": {
      "X-Custom-Auth": "custom-value",
      "X-Client-ID": "client-id"
    }
  }
}
```

### 响应转换

#### 提取嵌套数据

```json
{
  "responseTransform": {
    "dataPath": "data.items"
  }
}
```

#### 字段映射

```json
{
  "responseTransform": {
    "fieldMapping": {
      "userId": "id",
      "userName": "username",
      "userEmail": "email"
    }
  }
}
```

#### 展平嵌套对象

```json
{
  "responseTransform": {
    "flatten": true
  }
}
```

输入:
```json
{
  "user": {
    "name": "John",
    "address": {
      "city": "NYC"
    }
  }
}
```

输出:
```json
{
  "user_name": "John",
  "user_address_city": "NYC"
}
```

## 使用示例

### 示例 1: GET 请求获取用户信息

```json
{
  "name": "get_user_by_id",
  "title": "Get User By ID",
  "description": "Retrieve user information by ID",
  "method": "GET",
  "baseUrl": "https://jsonplaceholder.typicode.com",
  "path": "/users/{userId}",
  "parameters": [
    {
      "name": "userId",
      "in": "path",
      "description": "User ID",
      "required": true,
      "type": "integer"
    }
  ],
  "enabled": true
}
```

### 示例 2: POST 请求创建资源

```json
{
  "name": "create_post",
  "title": "Create Post",
  "description": "Create a new post",
  "method": "POST",
  "baseUrl": "https://jsonplaceholder.typicode.com",
  "path": "/posts",
  "requestBody": {
    "required": true,
    "schema": {
      "type": "object",
      "properties": {
        "title": {
          "type": "string",
          "description": "Post title"
        },
        "body": {
          "type": "string",
          "description": "Post content"
        },
        "userId": {
          "type": "integer",
          "description": "Author ID"
        }
      },
      "required": ["title", "body", "userId"]
    }
  },
  "enabled": true
}
```

### 示例 3: 带认证的 API 调用

```json
{
  "name": "search_github_repos",
  "title": "Search GitHub Repositories",
  "description": "Search for repositories on GitHub",
  "method": "GET",
  "baseUrl": "https://api.github.com",
  "path": "/search/repositories",
  "parameters": [
    {
      "name": "q",
      "in": "query",
      "description": "Search keyword",
      "required": true,
      "type": "string"
    },
    {
      "name": "sort",
      "in": "query",
      "type": "string",
      "enum": ["stars", "forks", "updated"],
      "default": "stars"
    }
  ],
  "auth": {
    "type": "bearer",
    "token": "ghp_yourtoken"
  },
  "responseTransform": {
    "dataPath": "items"
  },
  "enabled": true
}
```

## 配置加载

### 环境变量

在 `.env` 文件中配置:

```bash
# API 工具配置文件路径
MCP_API_TOOLS_CONFIG=./api-tools.json
```

### 默认路径

如果未设置环境变量,默认从项目根目录的 `api-tools.json` 加载。

### 从多个文件加载

```typescript
import { ApiToolLoader } from './tools/api/index.js';

const tools = await ApiToolLoader.loadFromFiles([
  './config/api-tools-1.json',
  './config/api-tools-2.json',
]);
```

### 从目录加载

```typescript
const tools = await ApiToolLoader.loadFromDirectory('./config/api-tools/');
```

## 集成到服务器

在 `src/server.ts` 中已自动集成:

```typescript
import { ApiToolLoader } from './tools/api/index.js';

// 加载 API 工具配置
const apiToolsConfigPath = process.env.MCP_API_TOOLS_CONFIG || 
  path.join(process.cwd(), 'api-tools.json');

const apiTools = await ApiToolLoader.loadFromFile(apiToolsConfigPath);
server.registerTools(apiTools);
```

## 工作流程

1. **定义配置**: 在 `api-tools.json` 中定义 API 工具
2. **启动服务**: 服务器启动时自动加载配置
3. **自动生成**: ApiToolBuilder 根据配置生成 MCP 工具
4. **注册工具**: 工具自动注册到 MCP Server
5. **调用执行**: 客户端调用工具,ApiExecutor 执行 HTTP 请求
6. **返回结果**: 响应数据经过转换后返回

## 优势特点

✅ **零代码开发** - 通过 JSON 配置即可创建工具
✅ **自动 Schema 生成** - 根据参数定义自动生成 JSON Schema
✅ **多种认证支持** - Bearer, Basic, API Key, Custom
✅ **灵活参数处理** - 支持 path, query, header, body 参数
✅ **响应数据转换** - 支持数据提取、字段映射、对象展平
✅ **全局配置复用** - 可定义全局配置供所有工具共享
✅ **配置验证** - 自动验证配置有效性
✅ **易于维护** - 集中管理所有 API 调用配置

## 扩展建议

1. **添加重试机制** - 在 ApiExecutor 中添加请求重试逻辑
2. **缓存支持** - 为 GET 请求添加响应缓存
3. **速率限制** - 添加请求速率限制功能
4. **Mock 模式** - 支持开发环境下的 Mock 数据
5. **日志增强** - 添加更详细的请求/响应日志
6. **错误处理** - 更精细的错误分类和处理
7. **参数验证** - 增强参数验证规则(正则、范围等)
8. **环境变量替换** - 支持在配置中使用环境变量

## 测试

服务器已启动并成功加载了 6 个 API 工具:
- ✅ get_user_by_id
- ✅ list_posts
- ✅ create_post
- ✅ update_post
- ✅ delete_post
- ✅ search_github_repos

可通过 MCP 客户端调用这些工具进行实际的 API 请求。

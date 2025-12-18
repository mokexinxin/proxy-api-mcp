# API 配置文件中使用环境变量指南

本指南介绍如何在 `api-tools.json` 配置文件中使用环境变量,使配置更加灵活和安全。

## 目录

- [功能概述](#功能概述)
- [环境变量语法](#环境变量语法)
- [使用示例](#使用示例)
- [最佳实践](#最佳实践)
- [常见问题](#常见问题)

## 功能概述

从版本 1.0 开始,API 工具配置文件支持环境变量替换功能,允许你在 JSON 配置中使用环境变量占位符。这带来以下好处:

- ✅ **安全性提升**: 敏感信息(如 API Token)不需要硬编码在配置文件中
- ✅ **环境隔离**: 不同环境(开发/测试/生产)可使用相同配置文件
- ✅ **灵活配置**: 通过环境变量快速切换 API 端点和参数
- ✅ **团队协作**: 配置文件可安全提交到版本控制系统

## 环境变量语法

### 基本语法

```json
{
  "baseUrl": "${ENV_VAR_NAME}"
}
```

在任何字符串值中使用 `${ENV_VAR_NAME}` 占位符,系统会自动替换为对应的环境变量值。

### 带默认值的语法

```json
{
  "baseUrl": "${API_BASE_URL:https://api.example.com}"
}
```

使用 `${ENV_VAR_NAME:default_value}` 语法可以指定默认值。如果环境变量不存在,将使用默认值。

### 支持的位置

环境变量占位符可以在以下位置使用:

- ✅ 全局配置 (globals)
- ✅ 工具的 baseUrl
- ✅ 工具的 path
- ✅ 请求头 (headers)
- ✅ 认证配置 (auth)
- ✅ 超时时间 (timeout)
- ✅ 任何字符串类型的配置值

## 使用示例

### 示例 1: 配置 API 基础 URL

**环境变量设置** (.env):
```bash
JSONPLACEHOLDER_BASE_URL=https://jsonplaceholder.typicode.com
```

**配置文件** (api-tools.json):
```json
{
  "name": "get_user_by_id",
  "method": "GET",
  "baseUrl": "${JSONPLACEHOLDER_BASE_URL}",
  "path": "/users/{userId}"
}
```

### 示例 2: 使用默认值

如果环境变量未设置,使用默认值:

```json
{
  "globals": {
    "timeout": "${API_TIMEOUT:30000}",
    "headers": {
      "User-Agent": "${USER_AGENT:DefinesysMCP/1.0}"
    }
  }
}
```

### 示例 3: 配置认证 Token

**环境变量设置** (.env):
```bash
GITHUB_TOKEN=ghp_your_github_token_here
```

**配置文件** (api-tools.json):
```json
{
  "name": "search_github_repos",
  "method": "GET",
  "baseUrl": "https://api.github.com",
  "path": "/search/repositories",
  "headers": {
    "Authorization": "Bearer ${GITHUB_TOKEN}",
    "Accept": "application/vnd.github.v3+json"
  }
}
```

### 示例 4: 多环境配置

**开发环境** (.env.development):
```bash
API_BASE_URL=https://dev-api.example.com
API_TOKEN=dev_token_123
API_TIMEOUT=60000
```

**生产环境** (.env.production):
```bash
API_BASE_URL=https://api.example.com
API_TOKEN=prod_token_xyz
API_TIMEOUT=30000
```

**配置文件** (api-tools.json):
```json
{
  "version": "1.0",
  "globals": {
    "baseUrl": "${API_BASE_URL}",
    "timeout": "${API_TIMEOUT:30000}",
    "headers": {
      "Authorization": "Bearer ${API_TOKEN}"
    }
  },
  "tools": [
    {
      "name": "get_data",
      "method": "GET",
      "path": "/data"
    }
  ]
}
```

### 示例 5: 组合使用

在同一个字符串中组合文本和环境变量:

```json
{
  "baseUrl": "https://${API_HOST:api.example.com}",
  "path": "/api/${API_VERSION:v1}/users"
}
```

## 最佳实践

### 1. 敏感信息管理

❌ **不推荐**: 硬编码敏感信息
```json
{
  "headers": {
    "Authorization": "Bearer ghp_1234567890abcdef"
  }
}
```

✅ **推荐**: 使用环境变量
```json
{
  "headers": {
    "Authorization": "Bearer ${API_TOKEN}"
  }
}
```

### 2. 提供合理的默认值

✅ **推荐**: 为非敏感配置提供默认值
```json
{
  "timeout": "${API_TIMEOUT:30000}",
  "headers": {
    "User-Agent": "${USER_AGENT:DefinesysMCP/1.0}"
  }
}
```

### 3. 环境变量命名规范

✅ **推荐**: 使用清晰的命名
```bash
# 良好的命名
API_BASE_URL=https://api.example.com
GITHUB_TOKEN=ghp_xxx
USER_SERVICE_URL=https://users.example.com

# 避免模糊的命名
URL=https://api.example.com
TOKEN=xxx
SERVICE=https://users.example.com
```

### 4. 文档化环境变量

在 `.env.example` 文件中记录所有可用的环境变量:

```bash
# API 工具相关环境变量

# API 基础 URL (必需)
API_BASE_URL=https://api.example.com

# API 认证 Token (必需,敏感信息)
# API_TOKEN=your_api_token_here

# GitHub API Token (可选,用于 GitHub 相关功能)
# GITHUB_TOKEN=your_github_token_here

# API 超时时间,单位:毫秒 (可选,默认: 30000)
# API_TIMEOUT=30000
```

### 5. 环境文件管理

```bash
# 项目结构
.
├── .env.example          # 环境变量模板(提交到 git)
├── .env                  # 本地开发环境变量(不提交)
├── .env.development      # 开发环境(不提交)
├── .env.production       # 生产环境(不提交)
└── api-tools.json        # API 配置(提交到 git)
```

## 工作原理

1. **加载配置**: 系统读取 `api-tools.json` 文件
2. **解析占位符**: 扫描配置中的 `${VAR_NAME}` 或 `${VAR_NAME:default}` 占位符
3. **替换变量**: 
   - 如果环境变量存在,使用环境变量值
   - 如果环境变量不存在但提供了默认值,使用默认值
   - 如果都不存在,记录警告并抛出错误
4. **类型转换**: 根据字段类型自动转换值(如数字、布尔值)
5. **应用配置**: 使用替换后的配置构建 API 工具

## 常见问题

### Q1: 如何知道配置中使用了哪些环境变量?

**A**: 启动服务时,系统会在日志中显示缺失的环境变量:

```
[WARN] Missing required environment variables in api-tools.json: API_TOKEN, GITHUB_TOKEN
```

### Q2: 环境变量值包含特殊字符怎么办?

**A**: 在 `.env` 文件中使用引号包裹:

```bash
API_TOKEN="Bearer token_with_special_chars!@#"
```

### Q3: 可以在数字类型字段中使用环境变量吗?

**A**: 可以!系统会自动进行类型转换:

```json
{
  "timeout": "${API_TIMEOUT:30000}"
}
```

如果 `API_TIMEOUT=60000`,会自动转换为数字 60000。

### Q4: 如何在路径参数中使用环境变量?

**A**: 直接在路径中使用占位符:

```json
{
  "path": "/api/${API_VERSION:v1}/users/{userId}"
}
```

### Q5: 环境变量不存在会发生什么?

**A**: 
- 如果有默认值,使用默认值
- 如果没有默认值,系统会记录警告并抛出错误,阻止服务启动

### Q6: 如何验证环境变量配置是否正确?

**A**: 使用 `npm run dev` 启动服务,查看控制台输出:

```bash
npm run dev
```

查看是否有类似警告:
```
[DEBUG] Replacing environment variables in API tools config
[INFO] Loaded 7 API tools from ./api-tools.json
```

## 示例项目

完整的示例配置文件请参考:
- [api-tools.json](../api-tools.json) - 主配置文件
- [.env.example](../.env.example) - 环境变量模板
- [examples/env-usage.ts](../examples/env-usage.ts) - 使用示例

## 相关文档

- [环境变量管理指南](./ENV_GUIDE.md)
- [API 工具开发指南](./API_TOOLS_GUIDE.md)
- [开发文档](./DEVELOPMENT.md)

## 更新日志

### v1.0.0 (2025-12-15)
- ✨ 新增环境变量替换功能
- ✨ 支持默认值语法
- ✨ 自动类型转换
- ✨ 验证和错误提示

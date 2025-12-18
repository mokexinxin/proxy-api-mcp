# 环境变量管理指南

## 概述

本项目使用集中式环境变量管理类 `EnvManager` 来管理所有环境变量,提供类型安全、验证和便捷的访问方式。

## 快速开始

### 1. 创建 .env 文件

复制 `.env.example` 文件并重命名为 `.env`:

```bash
cp .env.example .env
```

### 2. 配置环境变量

编辑 `.env` 文件,设置你需要的环境变量:

```bash
# MCP 服务配置
MCP_TRANSPORT=http
MCP_PORT=3000
MCP_SESSION_TIMEOUT=3600000
MCP_LOG_LEVEL=info
MCP_TOOLS_DIR=./tools

# API 工具配置文件路径
MCP_API_TOOLS_CONFIG=./api-tools.json

# Node 环境
NODE_ENV=development
```

## 使用方法

### 导入环境变量管理器

```typescript
import { env } from '@/config/env';
```

### 获取单个环境变量

```typescript
// 获取端口号
const port = env.get('MCP_PORT');
console.log(port); // 3000

// 获取传输模式
const transport = env.get('MCP_TRANSPORT');
console.log(transport); // 'http'

// 获取日志级别
const logLevel = env.get('MCP_LOG_LEVEL');
console.log(logLevel); // 'info'
```

### 获取所有环境变量

```typescript
const allEnv = env.getAll();
console.log(allEnv);
// {
//   MCP_TRANSPORT: 'http',
//   MCP_PORT: 3000,
//   MCP_SESSION_TIMEOUT: 3600000,
//   ...
// }
```

### 检查环境变量是否存在

```typescript
if (env.has('MCP_PORT')) {
  console.log('Port is configured');
}
```

### 验证环境变量

```typescript
try {
  env.validate();
  console.log('All environment variables are valid');
} catch (error) {
  console.error('Environment validation failed:', error.message);
}
```

### 判断运行环境

```typescript
if (env.isProduction()) {
  console.log('Running in production mode');
}

if (env.isDevelopment()) {
  console.log('Running in development mode');
}

if (env.isTest()) {
  console.log('Running in test mode');
}
```

### 打印环境变量配置

```typescript
env.print();
// 输出:
// Environment Configuration:
//   MCP_TRANSPORT: http
//   MCP_PORT: 3000
//   MCP_SESSION_TIMEOUT: 3600000
//   ...
```

## 添加新环境变量

### 步骤 1: 更新 .env.example

在 `.env.example` 文件中添加新的环境变量说明:

```bash
# 新功能配置
MY_NEW_FEATURE=true
```

### 步骤 2: 更新 EnvSchema 接口

在 `src/config/env.ts` 中的 `EnvSchema` 接口添加类型定义:

```typescript
export interface EnvSchema {
  // ... 现有配置
  
  // 新功能配置
  MY_NEW_FEATURE: boolean;
}
```

### 步骤 3: 添加验证规则

在 `envSchema` 对象中添加验证规则:

```typescript
const envSchema: Record<keyof EnvSchema, ValidationRule> = {
  // ... 现有规则
  
  MY_NEW_FEATURE: {
    required: false,  // 是否必需
    validate: (value: string) => ['true', 'false'].includes(value),
    errorMessage: 'MY_NEW_FEATURE must be true or false',
  },
};
```

### 步骤 4: 添加默认值(可选)

在 `defaultValues` 对象中添加默认值:

```typescript
const defaultValues: Partial<EnvSchema> = {
  // ... 现有默认值
  
  MY_NEW_FEATURE: false,
};
```

### 步骤 5: 更新解析逻辑(如果需要)

如果新环境变量需要特殊的类型转换,更新 `parseValue` 方法:

```typescript
private parseValue<K extends keyof EnvSchema>(key: K, value: string): EnvSchema[K] {
  switch (key) {
    case 'MCP_PORT':
    case 'MCP_SESSION_TIMEOUT':
      return parseInt(value, 10) as EnvSchema[K];
    case 'MY_NEW_FEATURE':
      return (value === 'true') as EnvSchema[K];
    default:
      return value as EnvSchema[K];
  }
}
```

### 步骤 6: 使用新环境变量

```typescript
import { env } from '@/config/env';

const featureEnabled = env.get('MY_NEW_FEATURE');
if (featureEnabled) {
  console.log('Feature is enabled');
}
```

## 实际使用示例

### 示例 1: 在服务器启动时使用

```typescript
// src/server.ts
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

async function main() {
  // 验证环境变量
  try {
    env.validate();
  } catch (error) {
    logger.error('Environment validation failed:', error);
    process.exit(1);
  }

  // 获取配置
  const transport = env.get('MCP_TRANSPORT');
  const port = env.get('MCP_PORT');
  const logLevel = env.get('MCP_LOG_LEVEL');

  // 设置日志级别
  logger.setLevel(logLevel);

  // 打印配置(开发环境)
  if (env.isDevelopment()) {
    env.print();
  }

  // 启动服务器
  console.log(`Starting server in ${transport} mode on port ${port}`);
}

main();
```

### 示例 2: 在配置文件中使用

```typescript
// src/config/database.ts
import { env } from './env.js';

export function getDatabaseConfig() {
  return {
    host: env.get('DB_HOST'),
    port: env.get('DB_PORT'),
    database: env.get('DB_NAME'),
    user: env.get('DB_USER'),
    password: env.get('DB_PASSWORD'),
  };
}
```

### 示例 3: 在中间件中使用

```typescript
// src/middleware/auth.ts
import { env } from '../config/env.js';

export function authMiddleware(req, res, next) {
  const jwtSecret = env.get('JWT_SECRET');
  const tokenExpiry = env.get('JWT_EXPIRY');
  
  // 使用配置进行认证
  // ...
}
```

### 示例 4: 在测试中使用

```typescript
// tests/server.test.ts
import { env } from '../src/config/env';

describe('Server Tests', () => {
  beforeAll(() => {
    // 设置测试环境变量
    env.set('NODE_ENV', 'test');
    env.set('MCP_PORT', 4000);
  });

  it('should use test configuration', () => {
    expect(env.isTest()).toBe(true);
    expect(env.get('MCP_PORT')).toBe(4000);
  });
});
```

## 支持的环境变量

| 变量名 | 类型 | 默认值 | 描述 |
|--------|------|--------|------|
| MCP_TRANSPORT | 'stdio' \| 'sse' \| 'http' | 'http' | MCP 传输模式 |
| MCP_PORT | number | 3000 | 服务器端口号 |
| MCP_SESSION_TIMEOUT | number | 3600000 | 会话超时时间(毫秒) |
| MCP_LOG_LEVEL | 'debug' \| 'info' \| 'warn' \| 'error' | 'info' | 日志级别 |
| MCP_TOOLS_DIR | string | './tools' | 工具目录路径 |
| MCP_API_TOOLS_CONFIG | string | './api-tools.json' | API 工具配置文件路径 |
| NODE_ENV | 'development' \| 'production' \| 'test' | 'development' | Node 运行环境 |

## 注意事项

1. **类型安全**: 所有环境变量都有明确的类型定义,编译时会进行类型检查
2. **自动转换**: 数字类型的环境变量会自动从字符串转换为数字
3. **验证机制**: 可以为每个环境变量添加自定义验证规则
4. **默认值**: 未设置的环境变量会使用预定义的默认值
5. **单例模式**: `env` 是单例实例,在整个应用中保持一致
6. **敏感信息**: 不要将 `.env` 文件提交到版本控制系统

## 最佳实践

1. **始终使用 env.get()**: 不要直接访问 `process.env`
2. **及时验证**: 在应用启动时调用 `env.validate()` 
3. **使用类型**: 利用 TypeScript 的类型系统避免错误
4. **文档同步**: 更新环境变量时同步更新 `.env.example`
5. **安全存储**: 生产环境使用安全的密钥管理服务

## 故障排查

### 环境变量未生效

1. 确认 `.env` 文件位于项目根目录
2. 确认环境变量名称拼写正确
3. 检查是否需要重启应用
4. 确认 `dotenv` 已正确导入

### 类型错误

1. 检查 `EnvSchema` 接口中的类型定义
2. 确认 `parseValue` 方法中的类型转换逻辑
3. 使用 `env.print()` 查看实际值

### 验证失败

1. 检查 `envSchema` 中的验证规则
2. 确认环境变量值符合验证规则
3. 查看错误消息获取详细信息

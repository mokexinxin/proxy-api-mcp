# 环境变量管理类使用摘要

## 快速开始

### 1. 导入环境变量管理器

```typescript
import { env } from './config/env';
```

### 2. 基本使用

```typescript
// 获取单个环境变量
const port = env.get('MCP_PORT');           // 3000
const transport = env.get('MCP_TRANSPORT'); // 'http'

// 获取所有环境变量
const allEnv = env.getAll();

// 检查环境变量是否存在
if (env.has('MCP_PORT')) {
  console.log('端口已配置');
}

// 验证环境变量
env.validate();

// 判断运行环境
if (env.isProduction()) {
  // 生产环境逻辑
}
```

## 已支持的环境变量

| 变量名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `MCP_TRANSPORT` | `'stdio' \| 'sse' \| 'http'` | `'http'` | MCP 传输模式 |
| `MCP_PORT` | `number` | `3000` | 服务器端口号 |
| `MCP_SESSION_TIMEOUT` | `number` | `3600000` | 会话超时时间(毫秒) |
| `MCP_LOG_LEVEL` | `'debug' \| 'info' \| 'warn' \| 'error'` | `'info'` | 日志级别 |
| `MCP_TOOLS_DIR` | `string` | `'./tools'` | 工具目录路径 |
| `MCP_API_TOOLS_CONFIG` | `string` | `'./api-tools.json'` | API 工具配置文件路径 |
| `NODE_ENV` | `'development' \| 'production' \| 'test'` | `'development'` | Node 运行环境 |

## 添加新环境变量的步骤

### 步骤 1: 更新 .env.example

```bash
# 在 .env.example 中添加
MY_NEW_VAR=default_value
```

### 步骤 2: 更新 EnvSchema 接口

在 `src/config/env.ts` 中:

```typescript
export interface EnvSchema {
  // ... 现有配置
  MY_NEW_VAR: string;  // 添加类型定义
}
```

### 步骤 3: 添加验证规则

```typescript
const envSchema: Record<keyof EnvSchema, ValidationRule> = {
  // ... 现有规则
  MY_NEW_VAR: {
    required: false,  // 是否必需
    validate: (value: string) => value.length > 0,
    errorMessage: 'MY_NEW_VAR cannot be empty',
  },
};
```

### 步骤 4: 添加默认值(可选)

```typescript
const defaultValues: Partial<EnvSchema> = {
  // ... 现有默认值
  MY_NEW_VAR: 'default_value',
};
```

### 步骤 5: 使用新环境变量

```typescript
const myVar = env.get('MY_NEW_VAR');
```

## 文件位置

- **环境变量类**: `src/config/env.ts`
- **配置模板**: `.env.example`
- **详细文档**: `docs/ENV_GUIDE.md`
- **使用示例**: `examples/env-usage.ts`

## 运行示例

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件
vim .env

# 运行示例
npx tsx examples/env-usage.ts
```

## 注意事项

1. ✅ 始终使用 `env.get()` 而不是直接访问 `process.env`
2. ✅ 在应用启动时调用 `env.validate()` 验证配置
3. ✅ 利用 TypeScript 的类型系统避免错误
4. ✅ 不要将 `.env` 文件提交到版本控制
5. ✅ 更新环境变量时同步更新 `.env.example`

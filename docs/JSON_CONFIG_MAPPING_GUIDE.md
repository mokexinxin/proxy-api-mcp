# JSON配置映射使用指南

## 概述

JSON配置映射功能允许您通过环境变量中的简单key来加载预定义的JSON配置文件集合，而不需要手动指定每个JSON文件的路径。

## 功能特性

1. **JSON文件自动打包**：构建时自动将JSON配置文件复制到dist目录
2. **环境变量映射加载**：通过配置key快速加载对应的JSON文件集合
3. **支持多配置组合**：可以同时加载多个配置集，用逗号分隔
4. **向后兼容**：保持对原有`MCP_API_TOOLS_CONFIG`方式的支持

## 快速开始

### 1. 配置环境变量

在您的`.env`文件中添加：

```bash
# 加载单个配置
MCP_JSON_CONFIG=kingdee_basic

# 或者加载多个配置（逗号分隔）
MCP_JSON_CONFIG=kingdee_basic,kingdee_finance

# 或者加载所有配置
MCP_JSON_CONFIG=kingdee_all
```

### 2. 启动服务

```bash
npm run build
npm start
```

## 可用的配置Keys

当前系统预定义了以下配置keys：

| Key | 名称 | 说明 |
|-----|------|------|
| `kingdee_basic` | 金蝶云星空-基础管理 | 基础资料、消息平台等基础管理功能 |
| `kingdee_finance` | 金蝶云星空-财务会计 | 总账、应收应付款管理、存货核算等财务会计功能 |
| `kingdee_scm` | 金蝶云星空-供应链管理 | 库存管理、销售管理、供应商管理、组织间结算等 |
| `kingdee_manufacture` | 金蝶云星空-生产制造 | 生产管理、车间管理、工程数据管理等 |
| `kingdee_tax` | 金蝶云星空-税务管理 | 发票管理等税务管理功能 |
| `kingdee_employee` | 金蝶云星空-员工服务 | 人人报销等员工服务功能 |
| `kingdee_all` | 金蝶云星空-全部模块 | 所有金蝶云星空功能模块 |

## 使用示例

### 示例1：只加载基础管理模块

```bash
MCP_JSON_CONFIG=kingdee_basic
```

这将加载：
- `kingdee_jichuguanli_jichuziliao.json`
- `kingdee_jichuguanli_xiaoxipingtai.json`

### 示例2：加载财务和供应链模块

```bash
MCP_JSON_CONFIG=kingdee_finance,kingdee_scm
```

这将加载：
- 财务会计相关的5个JSON文件
- 供应链管理相关的4个JSON文件

### 示例3：加载所有模块

```bash
MCP_JSON_CONFIG=kingdee_all
```

这将加载所有16个JSON配置文件。

## 添加新的配置映射

如果您需要添加新的配置映射，请编辑 `src/tools/api/json-config-mapping.ts` 文件：

```typescript
export const JSON_CONFIG_MAPPINGS: JsonConfigMapping[] = [
  // ... 现有配置
  
  // 添加新的配置
  {
    key: 'your_config_key',
    name: '您的配置名称',
    description: '配置说明',
    files: [
      'relative/path/to/config1.json',
      'relative/path/to/config2.json',
    ],
  },
];
```

## 技术实现

### 构建配置

在`package.json`中，构建脚本已配置为自动复制JSON文件：

```json
"scripts": {
  "build": "npm run clean && tsc && npm run copy:json",
  "copy:json": "mkdir -p dist/tools/api/json/kingdee && cp -r src/tools/api/json/kingdee/*.json dist/tools/api/json/kingdee/"
}
```

### 加载优先级

系统按以下优先级加载配置：

1. **JSON配置映射** (`MCP_JSON_CONFIG`) - 优先级最高
2. **API工具配置文件** (`MCP_API_TOOLS_CONFIG`) - 向后兼容

两种方式可以同时使用，工具会合并加载。

## 常见问题

### Q1: 如何查看可用的配置keys？

在开发环境中启动服务时，日志会显示可用的配置keys。或者查看 `src/tools/api/json-config-mapping.ts` 文件。

### Q2: 配置key错误会怎样？

如果配置了无效的key，系统会记录警告日志，但不会中断服务启动。只有有效的key会被加载。

### Q3: 可以同时使用MCP_JSON_CONFIG和MCP_API_TOOLS_CONFIG吗？

可以。两种配置方式可以同时使用，所有工具会被合并注册。

### Q4: JSON文件没有被打包到dist怎么办？

确保运行了完整的构建命令：
```bash
npm run build
```

而不是只运行：
```bash
tsc
```

## 环境变量配置示例

完整的`.env`配置示例：

```bash
# MCP服务配置
MCP_TRANSPORT=http
MCP_PORT=3000
MCP_LOG_LEVEL=info

# JSON配置映射（新方式，推荐）
MCP_JSON_CONFIG=kingdee_basic,kingdee_finance

# API工具配置（老方式，向后兼容）
MCP_API_TOOLS_CONFIG=./api-tools.json

# 金蝶云星空配置
KINGDEE_DOMAIN=https://your-domain.com
KINGDEE_ACCT_ID=your_account_id
KINGDEE_USERNAME=your_username
KINGDEE_APP_ID=your_app_id
KINGDEE_SECRET=your_secret
KINGDEE_LCID=2052
KINGDEE_ALGORITHM=RSA
```

## 总结

JSON配置映射功能简化了配置管理，让您可以通过简单的key来加载复杂的工具集合。这对于管理大量JSON配置文件特别有用，同时保持了系统的灵活性和可扩展性。

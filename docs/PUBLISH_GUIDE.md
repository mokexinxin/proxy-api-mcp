# NPM 发布指南

本指南介绍如何将 definesys-mcp 发布到 npm 平台。

## 准备工作

### 1. 注册 npm 账号

如果还没有 npm 账号,请访问 [npmjs.com](https://www.npmjs.com/) 注册。

### 2. 登录 npm

在终端中登录你的 npm 账号:

```bash
npm login
```

按提示输入:
- Username (用户名)
- Password (密码)
- Email (邮箱)
- One-time password (如果启用了双因素认证)

验证登录状态:

```bash
npm whoami
```

### 3. 配置 Git 仓库信息

编辑 [`package.json`](file:///home/harry/node/proxy-api-mcp/package.json),更新以下字段为你的实际仓库地址:

```json
{
  "repository": {
    "type": "git",
    "url": "https://github.com/yourusername/definesys-mcp.git"
  },
  "bugs": {
    "url": "https://github.com/yourusername/definesys-mcp/issues"
  },
  "homepage": "https://github.com/yourusername/definesys-mcp#readme"
}
```

## 发布流程

### 使用自动化脚本 (推荐)

我们提供了一个自动化发布脚本 [`publish.sh`](file:///home/harry/node/proxy-api-mcp/publish.sh),它会自动完成以下步骤:

#### 交互式发布

```bash
./publish.sh
```

脚本会引导你完成:
1. ✅ 检查 npm 登录状态
2. ✅ 检查 Git 工作区状态
3. ✅ 运行代码检查 (lint)
4. ✅ 构建项目
5. ✅ 预览发布文件列表
6. ✅ 选择版本更新类型
7. ✅ 发布到 npm
8. ✅ 创建 Git 标签 (可选)

#### 命令行参数

```bash
# 自动发布 patch 版本
./publish.sh --version patch

# 发布到 beta 标签
./publish.sh --tag beta

# 跳过测试
./publish.sh --skip-tests

# 查看帮助
./publish.sh --help
```

### 手动发布

如果你想手动控制每一步:

#### 1. 运行检查

```bash
npm run lint
```

#### 2. 构建项目

```bash
npm run build
```

#### 3. 预览发布文件

检查哪些文件会被发布:

```bash
npx npm-packlist
```

这些文件由 [`package.json`](file:///home/harry/node/proxy-api-mcp/package.json) 的 `files` 字段和 [`.npmignore`](file:///home/harry/node/proxy-api-mcp/.npmignore) 控制。

#### 4. 更新版本号

```bash
# Patch 版本 (bug 修复): 1.0.0 -> 1.0.1
npm version patch

# Minor 版本 (新功能): 1.0.0 -> 1.1.0
npm version minor

# Major 版本 (破坏性更新): 1.0.0 -> 2.0.0
npm version major

# 或手动指定版本
npm version 1.2.3
```

#### 5. 发布到 npm

```bash
# 发布到 latest 标签
npm publish --access public

# 发布到特定标签 (如 beta)
npm publish --access public --tag beta
```

#### 6. 创建 Git 标签

```bash
git tag -a v1.0.0 -m "Release 1.0.0"
git push origin main
git push origin v1.0.0
```

## 版本管理策略

遵循 [语义化版本](https://semver.org/lang/zh-CN/) 规范:

- **MAJOR** (主版本): 不兼容的 API 修改
- **MINOR** (次版本): 向下兼容的功能性新增
- **PATCH** (修订版本): 向下兼容的问题修正

### 示例

- `1.0.0` - 首次稳定发布
- `1.0.1` - 修复 bug
- `1.1.0` - 添加新功能
- `2.0.0` - 破坏性变更

## NPM 标签

npm 支持使用标签来管理不同的发布渠道:

- `latest` - 稳定版本 (默认)
- `beta` - 测试版本
- `alpha` - 早期版本
- `next` - 下一个版本

安装特定标签的版本:

```bash
# 安装最新稳定版
npm install definesys-mcp

# 安装 beta 版本
npm install definesys-mcp@beta
```

## 发布后验证

### 1. 检查 npm 包页面

访问 https://www.npmjs.com/package/definesys-mcp 查看包信息。

### 2. 测试 npx 命令

```bash
# 清除本地 npm 缓存
npm cache clean --force

# 测试 npx 运行
npx definesys-mcp@latest
```

### 3. 测试全局安装

```bash
npm install -g definesys-mcp
definesys-mcp
```

## 撤销已发布的版本

如果发布了错误的版本,可以在 72 小时内撤销:

```bash
# 撤销特定版本
npm unpublish definesys-mcp@1.0.1

# 撤销整个包 (谨慎使用!)
npm unpublish definesys-mcp --force
```

**注意**: 
- 撤销后的包名 24 小时内不能重新发布
- 建议使用 `npm deprecate` 而不是 `unpublish`

```bash
# 标记某个版本为废弃
npm deprecate definesys-mcp@1.0.1 "此版本有严重 bug,请升级到 1.0.2"
```

## 配置文件说明

### package.json 关键字段

- **name**: 包名,需要在 npm 上唯一
- **version**: 当前版本号
- **bin**: 定义可执行命令,使 npx 能够运行
- **files**: 指定发布到 npm 的文件
- **main**: CommonJS 模块入口
- **types**: TypeScript 类型定义入口
- **engines**: 指定 Node.js 版本要求

### .npmignore

控制哪些文件不被发布到 npm (类似 .gitignore)。

### .npmrc

npm 配置文件,当前配置:
- `access=public` - 包为公开访问
- `save-exact=true` - 保存精确版本号
- `engine-strict=true` - 严格检查引擎版本

## 常见问题

### 1. 包名已被占用

如果包名 `definesys-mcp` 已被占用,需要更换包名:

```json
{
  "name": "@yourusername/definesys-mcp"
}
```

使用作用域包名需要发布到对应的组织或个人命名空间。

### 2. 403 错误

```bash
npm ERR! code E403
npm ERR! 403 403 Forbidden
```

可能原因:
- 未登录或登录过期: `npm login`
- 包名已被占用: 更改包名
- 权限不足: 检查包的访问权限

### 3. 发布的文件不完整

检查 `.npmignore` 和 `package.json` 的 `files` 字段。

使用 `npx npm-packlist` 预览发布文件列表。

### 4. npx 运行失败

确保:
- `package.json` 中定义了 `bin` 字段
- bin 指向的文件包含 shebang: `#!/usr/bin/env node`
- bin 文件有执行权限

## 最佳实践

1. **发布前测试**: 使用 `npm pack` 创建本地测试包
2. **版本控制**: 遵循语义化版本规范
3. **Changelog**: 维护 CHANGELOG.md 记录版本变更
4. **文档更新**: 确保 README.md 与代码同步
5. **CI/CD**: 使用 GitHub Actions 自动化发布流程
6. **双因素认证**: 在 npm 账号中启用 2FA 提高安全性

## 参考资源

- [npm 官方文档 - Publishing](https://docs.npmjs.com/cli/v8/commands/npm-publish)
- [语义化版本规范](https://semver.org/lang/zh-CN/)
- [创建 npx 可执行包](https://www.sandromaglione.com/articles/build-and-publish-an-npx-command-to-npm-with-typescript)
- [npm 包配置指南](https://docs.npmjs.com/cli/v8/configuring-npm/package-json)

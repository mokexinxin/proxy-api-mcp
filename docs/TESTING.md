# 测试指南

## HTTP 服务器测试

### 1. 启动服务器

```bash
npm run build
MCP_TRANSPORT=http MCP_PORT=3000 npm start
```

### 2. 健康检查

```bash
curl http://localhost:3000/health
```

预期输出:
```json
{"status":"healthy","sessions":0,"tools":2}
```

### 3. 测试工具列表和调用

由于 MCP 使用 SSE (Server-Sent Events) 格式,建议使用 MCP 客户端进行测试。

## 使用 Claude Desktop 测试

### 1. 配置 Claude Desktop

编辑配置文件:
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

添加配置:

**HTTP 模式**:
```json
{
  "mcpServers": {
    "definesys-mcp": {
      "type": "streamableHttp",
      "url": "http://localhost:3000/mcp",
      "timeout": 60000
    }
  }
}
```

**Stdio 模式**:
```json
{
  "mcpServers": {
    "definesys-mcp": {
      "command": "node",
      "args": ["/path/to/definesys-mcp/dist/server.js"],
      "env": {
        "MCP_TRANSPORT": "stdio"
      }
    }
  }
}
```

### 2. 在 Claude 中测试

重启 Claude Desktop 后,可以尝试:

1. **查看可用工具**: "列出所有可用的工具"

2. **测试 Echo 工具**:
   - "使用 echo 工具发送消息 'Hello MCP'"
   - "用 echo 工具把 'test message' 转成大写"

3. **测试 Calculator 工具**:
   - "用计算器工具计算 10 + 20"
   - "计算 100 除以 5"
   - "15 乘以 3 等于多少"

## Stdio 模式测试

### 1. 启动 Stdio 服务器

```bash
npm run build
MCP_TRANSPORT=stdio node dist/server.js
```

服务器将等待来自 stdin 的 JSON-RPC 消息。

### 2. 手动发送测试消息

由于 Stdio 模式是双向流通信,建议直接在 Claude Desktop 或其他 MCP 客户端中测试。

## 验证功能

### 成功指标

✅ 服务器成功启动,日志显示工具已注册  
✅ 健康检查端点返回正确信息  
✅ 会话正常创建和管理  
✅ 工具调用成功,返回预期结果  
✅ 错误处理正常(如调用不存在的工具)  

### 查看日志

服务器会输出结构化日志,包括:
- 工具注册信息
- 会话创建和关闭
- 工具调用请求和结果
- 错误信息

调整日志级别:
```bash
MCP_LOG_LEVEL=debug npm start
```

## 故障排查

### 问题: 端口被占用

```bash
# 查找占用进程
lsof -ti:3000 | xargs kill -9
```

### 问题: Session not found

重启服务器会清空所有会话,需要重新初始化。

### 问题: 工具调用失败

检查日志中的错误详情,确认:
- 参数是否符合 inputSchema
- 工具处理器是否有异常
- 网络连接是否正常

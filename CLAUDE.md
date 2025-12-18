# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

definesys-mcp is a flexible MCP (Model Context Protocol) framework for quickly converting APIs to MCP tools. It provides a simplified abstraction layer over the official @modelcontextprotocol/sdk, enabling developers to define tools declaratively without handling protocol details.

## Common Commands

```bash
npm run build      # Compile TypeScript to dist/
npm run dev        # Run development server with tsx
npm start          # Run compiled server from dist/
npm run lint       # Run ESLint on src/
npm test           # Run Jest tests
```

## Architecture

### Core Components (src/core/)

- **McpServer** (`server.ts`): Main wrapper around the official MCP SDK Server. Coordinates registry, router, and session management. Handles `tools/list` and `tools/call` MCP requests.

- **ToolRegistry** (`registry.ts`): Stores and validates tool configurations. Converts internal tool configs to MCP format.

- **ToolRouter** (`router.ts`): Routes incoming tool calls to the appropriate handler. Performs input validation via SchemaValidator before execution.

- **SessionManager** (`session.ts`): Manages client session lifecycle with timeout handling and cleanup.

### Transport Layer (src/core/transports/)

- **stdio.ts**: For local process communication (Claude Desktop, IDE plugins)
- **http.ts**: Streamable HTTP transport for multi-client network access

### Tool Definition (src/tools/)

- **types.ts**: Core type definitions including `ToolConfig`, `ToolHandler`, `ToolResult`, `ToolContext`
- **validator.ts**: JSON Schema validation using Zod

### Creating a Tool

Tools are defined as `ToolConfig` objects with:
- `name`: Unique identifier (lowercase + underscores)
- `description`: Helps LLM understand when to use the tool
- `inputSchema`: JSON Schema for parameter validation
- `handler`: Async function receiving `(args, context)` and returning `ToolResult`

Example pattern (see `src/tools/examples/echo.ts`):
```typescript
export const myTool: ToolConfig = {
  name: 'my_tool',
  description: 'Description for LLM',
  inputSchema: { type: 'object', properties: {...}, required: [...] },
  handler: async (args, context) => ({
    content: [{ type: 'text', text: 'result' }],
    structuredContent: { ... }
  })
};
```

### Starting a Server

Stdio mode (for Claude Desktop):
```typescript
import { McpServer, startStdioServer, myTool } from 'definesys-mcp';
const server = new McpServer({ name: 'my-server', version: '1.0.0' });
server.registerTool(myTool);
await startStdioServer(server);
```

HTTP mode (for network access):
```typescript
import { McpServer, startHttpServer, myTool } from 'definesys-mcp';
const server = new McpServer({ name: 'my-server', version: '1.0.0' });
server.registerTool(myTool);
await startHttpServer(server, { port: 3000, path: '/mcp' });
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| MCP_TRANSPORT | http | stdio / sse / http |
| MCP_PORT | 3000 | HTTP/SSE port |
| MCP_SESSION_TIMEOUT | 3600000 | Session timeout (ms) |
| MCP_LOG_LEVEL | info | debug / info / warn / error |

## TypeScript Configuration

- ES2022 target with ESM modules
- Strict mode enabled with all strict flags
- Source maps and declaration files generated
- Output to `dist/` directory

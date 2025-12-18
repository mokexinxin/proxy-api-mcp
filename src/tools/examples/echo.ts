/**
 * Echo 工具 - 简单回显输入内容
 */

import { type ToolConfig } from '../types.js';

export const echoTool: ToolConfig = {
  name: 'echo',
  title: 'Echo Tool',
  description: 'Echoes back the input message. Useful for testing the MCP server.',
  
  inputSchema: {
    type: 'object',
    properties: {
      message: {
        type: 'string',
        description: 'The message to echo back',
      },
      uppercase: {
        type: 'boolean',
        description: 'Whether to convert the message to uppercase',
      },
    },
    required: ['message'],
  },

  outputSchema: {
    type: 'object',
    properties: {
      original: {
        type: 'string',
        description: 'The original message',
      },
      echoed: {
        type: 'string',
        description: 'The echoed message',
      },
      timestamp: {
        type: 'string',
        description: 'Timestamp of the echo',
      },
    },
    required: ['original', 'echoed', 'timestamp'],
  },

  handler: (args, context) => {
    const message = args.message as string;
    const uppercase = args.uppercase as boolean | undefined;

    const echoed = uppercase ? message.toUpperCase() : message;
    const timestamp = new Date(context.timestamp).toISOString();

    const result = {
      original: message,
      echoed,
      timestamp,
    };

    return {
      content: [
        {
          type: 'text',
          text: `Echo: ${echoed}`,
        },
      ],
      structuredContent: result,
    };
  },
};

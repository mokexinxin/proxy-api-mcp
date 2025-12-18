/**
 * API 配置中环境变量使用示例
 * 
 * 本示例演示如何在 api-tools.json 配置文件中使用环境变量
 */

import { ApiToolLoader } from '../src/tools/api/loader.js';
import {
  replaceEnvVariables,
  validateEnvVariables,
  extractEnvVariables,
  hasEnvPlaceholder,
} from '../src/utils/env-replacer.js';

/**
 * 示例 1: 基本的环境变量替换
 */
function example1BasicReplacement() {
  console.log('\n=== 示例 1: 基本的环境变量替换 ===\n');

  const config = {
    baseUrl: '${API_BASE_URL}',
    timeout: '${API_TIMEOUT}',
    headers: {
      Authorization: 'Bearer ${API_TOKEN}',
    },
  };

  console.log('原始配置:', JSON.stringify(config, null, 2));

  // 设置环境变量(实际使用时应在 .env 文件中设置)
  process.env.API_BASE_URL = 'https://api.example.com';
  process.env.API_TIMEOUT = '30000';
  process.env.API_TOKEN = 'demo_token_123';

  const result = replaceEnvVariables(config);
  console.log('\n替换后的配置:', JSON.stringify(result, null, 2));
}

/**
 * 示例 2: 使用默认值
 */
function example2WithDefaults() {
  console.log('\n=== 示例 2: 使用默认值 ===\n');

  const config = {
    baseUrl: '${API_BASE_URL:https://api.example.com}',
    timeout: '${API_TIMEOUT:30000}',
    headers: {
      'User-Agent': '${USER_AGENT:DefinesysMCP/1.0}',
    },
  };

  console.log('原始配置:', JSON.stringify(config, null, 2));

  // 清除可能存在的环境变量
  delete process.env.API_BASE_URL;
  delete process.env.API_TIMEOUT;
  delete process.env.USER_AGENT;

  const result = replaceEnvVariables(config);
  console.log('\n替换后的配置(使用默认值):', JSON.stringify(result, null, 2));
}

/**
 * 示例 3: 验证环境变量
 */
function example3Validation() {
  console.log('\n=== 示例 3: 验证环境变量 ===\n');

  const config = {
    baseUrl: '${API_BASE_URL}',
    token: '${API_TOKEN}',
    optionalValue: '${OPTIONAL_VALUE:default}',
  };

  console.log('配置:', JSON.stringify(config, null, 2));

  // 设置部分环境变量
  process.env.API_BASE_URL = 'https://api.example.com';
  delete process.env.API_TOKEN; // API_TOKEN 未设置

  const validation = validateEnvVariables(config);
  console.log('\n验证结果:', validation);

  if (!validation.valid) {
    console.log('缺失的环境变量:', validation.missing.join(', '));
  }
}

/**
 * 示例 4: 提取环境变量名称
 */
function example4ExtractVariables() {
  console.log('\n=== 示例 4: 提取环境变量名称 ===\n');

  const str1 = '${API_BASE_URL}/api/${API_VERSION}/users';
  const str2 = 'Bearer ${API_TOKEN}';
  const str3 = '${TIMEOUT:30000}';

  console.log(`字符串: "${str1}"`);
  console.log('包含环境变量:', extractEnvVariables(str1));

  console.log(`\n字符串: "${str2}"`);
  console.log('包含环境变量:', extractEnvVariables(str2));

  console.log(`\n字符串: "${str3}"`);
  console.log('包含环境变量:', extractEnvVariables(str3));
}

/**
 * 示例 5: 检查是否包含占位符
 */
function example5HasPlaceholder() {
  console.log('\n=== 示例 5: 检查是否包含占位符 ===\n');

  const strings = [
    'https://api.example.com',
    '${API_BASE_URL}',
    'Bearer ${TOKEN}',
    '${API_URL:https://api.example.com}',
  ];

  strings.forEach(str => {
    console.log(`"${str}" 包含占位符: ${hasEnvPlaceholder(str)}`);
  });
}

/**
 * 示例 6: 从配置文件加载 API 工具
 */
async function example6LoadApiTools() {
  console.log('\n=== 示例 6: 从配置文件加载 API 工具 ===\n');

  // 设置必需的环境变量
  process.env.JSONPLACEHOLDER_BASE_URL = 'https://jsonplaceholder.typicode.com';
  process.env.API_TIMEOUT = '30000';
  process.env.USER_AGENT = 'DefinesysMCP/1.0';

  try {
    const configPath = './api-tools.json';
    console.log(`从 ${configPath} 加载 API 工具配置...`);

    const tools = await ApiToolLoader.loadFromFile(configPath);

    console.log(`\n成功加载 ${tools.length} 个 API 工具:`);
    tools.forEach((tool, index) => {
      console.log(`  ${index + 1}. ${tool.name} - ${tool.description}`);
    });
  } catch (error) {
    console.error('加载失败:', error instanceof Error ? error.message : error);
  }
}

/**
 * 示例 7: 多环境配置
 */
function example7MultiEnvironment() {
  console.log('\n=== 示例 7: 多环境配置 ===\n');

  const config = {
    version: '1.0',
    globals: {
      baseUrl: '${API_BASE_URL}',
      timeout: '${API_TIMEOUT:30000}',
      headers: {
        Authorization: 'Bearer ${API_TOKEN}',
      },
    },
  };

  console.log('配置模板:', JSON.stringify(config, null, 2));

  // 开发环境
  console.log('\n--- 开发环境 ---');
  process.env.API_BASE_URL = 'https://dev-api.example.com';
  process.env.API_TOKEN = 'dev_token_123';
  delete process.env.API_TIMEOUT;

  const devConfig = replaceEnvVariables({ ...config });
  console.log('开发环境配置:', JSON.stringify(devConfig, null, 2));

  // 生产环境
  console.log('\n--- 生产环境 ---');
  process.env.API_BASE_URL = 'https://api.example.com';
  process.env.API_TOKEN = 'prod_token_xyz';
  process.env.API_TIMEOUT = '15000';

  const prodConfig = replaceEnvVariables({ ...config });
  console.log('生产环境配置:', JSON.stringify(prodConfig, null, 2));
}

/**
 * 示例 8: 错误处理
 */
function example8ErrorHandling() {
  console.log('\n=== 示例 8: 错误处理 ===\n');

  const config = {
    baseUrl: '${REQUIRED_API_URL}',
    token: '${REQUIRED_TOKEN}',
  };

  console.log('配置:', JSON.stringify(config, null, 2));

  // 清除环境变量,模拟缺失情况
  delete process.env.REQUIRED_API_URL;
  delete process.env.REQUIRED_TOKEN;

  try {
    replaceEnvVariables(config);
  } catch (error) {
    console.log('\n捕获到错误:', error instanceof Error ? error.message : error);
    console.log('错误类型:', error?.constructor.name);
  }
}

/**
 * 示例 9: 复杂对象替换
 */
function example9ComplexObject() {
  console.log('\n=== 示例 9: 复杂对象替换 ===\n');

  const config = {
    version: '1.0',
    globals: {
      baseUrl: '${API_BASE_URL:https://api.example.com}',
      timeout: '${API_TIMEOUT:30000}',
    },
    tools: [
      {
        name: 'get_user',
        baseUrl: '${USER_SERVICE_URL}',
        path: '/users/{id}',
        headers: {
          Authorization: 'Bearer ${API_TOKEN}',
          'X-API-Key': '${API_KEY:default_key}',
        },
      },
      {
        name: 'get_posts',
        baseUrl: '${POST_SERVICE_URL:https://posts.example.com}',
        path: '/posts',
      },
    ],
  };

  console.log('原始配置:', JSON.stringify(config, null, 2));

  // 设置环境变量
  process.env.API_BASE_URL = 'https://api.example.com';
  process.env.USER_SERVICE_URL = 'https://users.example.com';
  process.env.API_TOKEN = 'secret_token';
  delete process.env.API_KEY;
  delete process.env.POST_SERVICE_URL;

  const result = replaceEnvVariables(config);
  console.log('\n替换后的配置:', JSON.stringify(result, null, 2));
}

/**
 * 主函数 - 运行所有示例
 */
async function main() {
  console.log('='.repeat(70));
  console.log('API 配置中环境变量使用示例');
  console.log('='.repeat(70));

  try {
    // 运行所有示例
    example1BasicReplacement();
    example2WithDefaults();
    example3Validation();
    example4ExtractVariables();
    example5HasPlaceholder();
    await example6LoadApiTools();
    example7MultiEnvironment();
    example8ErrorHandling();
    example9ComplexObject();

    console.log(`\n${'='.repeat(70)}`);
    console.log('所有示例执行完成!');
    console.log('='.repeat(70));
  } catch (error) {
    console.error('\n执行示例时出错:', error);
    process.exit(1);
  }
}

// 运行示例
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export {
  example1BasicReplacement,
  example2WithDefaults,
  example3Validation,
  example4ExtractVariables,
  example5HasPlaceholder,
  example6LoadApiTools,
  example7MultiEnvironment,
  example8ErrorHandling,
  example9ComplexObject,
};

/**
 * 环境变量使用示例
 * 
 * 本文件展示如何在项目中使用环境变量管理类
 */

import { env } from '../src/config/env.js';

// ===== 示例 1: 获取单个环境变量 =====
function example1() {
  console.log('\n===== 示例 1: 获取单个环境变量 =====');
  
  const port = env.get('MCP_PORT');
  console.log(`服务器端口: ${port}`);
  
  const transport = env.get('MCP_TRANSPORT');
  console.log(`传输模式: ${transport}`);
  
  const logLevel = env.get('MCP_LOG_LEVEL');
  console.log(`日志级别: ${logLevel}`);
}

// ===== 示例 2: 获取所有环境变量 =====
function example2() {
  console.log('\n===== 示例 2: 获取所有环境变量 =====');
  
  const allEnv = env.getAll();
  console.log('所有环境变量:', allEnv);
}

// ===== 示例 3: 检查环境变量是否存在 =====
function example3() {
  console.log('\n===== 示例 3: 检查环境变量是否存在 =====');
  
  if (env.has('MCP_PORT')) {
    console.log('✓ MCP_PORT 已配置');
  }
  
  if (env.has('MCP_API_TOOLS_CONFIG')) {
    console.log('✓ MCP_API_TOOLS_CONFIG 已配置');
  }
}

// ===== 示例 4: 验证环境变量 =====
function example4() {
  console.log('\n===== 示例 4: 验证环境变量 =====');
  
  try {
    env.validate();
    console.log('✓ 所有环境变量验证通过');
  } catch (error) {
    console.error('✗ 环境变量验证失败:', error);
  }
}

// ===== 示例 5: 判断运行环境 =====
function example5() {
  console.log('\n===== 示例 5: 判断运行环境 =====');
  
  if (env.isProduction()) {
    console.log('当前环境: Production');
  } else if (env.isDevelopment()) {
    console.log('当前环境: Development');
  } else if (env.isTest()) {
    console.log('当前环境: Test');
  }
}

// ===== 示例 6: 在配置中使用环境变量 =====
function example6() {
  console.log('\n===== 示例 6: 在配置中使用环境变量 =====');
  
  const serverConfig = {
    name: 'definesys-mcp',
    version: '1.0.0',
    transport: env.get('MCP_TRANSPORT'),
    port: env.get('MCP_PORT'),
    sessionTimeout: env.get('MCP_SESSION_TIMEOUT'),
    logLevel: env.get('MCP_LOG_LEVEL'),
  };
  
  console.log('服务器配置:', serverConfig);
}

// ===== 示例 7: 条件逻辑 =====
function example7() {
  console.log('\n===== 示例 7: 条件逻辑 =====');
  
  const port = env.get('MCP_PORT');
  
  if (port < 1024) {
    console.log('警告: 使用特权端口,可能需要管理员权限');
  } else {
    console.log('使用非特权端口:', port);
  }
  
  const timeout = env.get('MCP_SESSION_TIMEOUT');
  const minutes = timeout / 1000 / 60;
  console.log(`会话超时时间: ${minutes} 分钟`);
}

// ===== 示例 8: 打印环境变量配置 =====
function example8() {
  console.log('\n===== 示例 8: 打印环境变量配置 =====');
  env.print();
}

// 运行所有示例
async function runAllExamples() {
  console.log('========================================');
  console.log('环境变量使用示例');
  console.log('========================================');
  
  example1();
  example2();
  example3();
  example4();
  example5();
  example6();
  example7();
  example8();
  
  console.log('\n========================================');
  console.log('所有示例执行完成');
  console.log('========================================\n');
}

// 执行示例
runAllExamples().catch(console.error);

/**
 * 预处理器使用示例
 */

import { PreprocessorRegistry } from '../preprocessor.js';
import { 
  AddTimestampPreprocessor,
  AuthTokenPreprocessor,
  RequestLoggerPreprocessor,
  UrlEncodePreprocessor,
} from './example.js';

/**
 * 注册所有预处理器
 * 在应用启动时调用此函数
 */
export function registerDefaultPreprocessors(): void {
  // 注册时间戳预处理器
  PreprocessorRegistry.register(new AddTimestampPreprocessor());

  // 注册认证令牌预处理器
  PreprocessorRegistry.register(new AuthTokenPreprocessor());

  // 注册请求日志预处理器
  PreprocessorRegistry.register(new RequestLoggerPreprocessor());

  // 注册URL编码预处理器
  PreprocessorRegistry.register(new UrlEncodePreprocessor());

  // 也可以使用批量注册
  // PreprocessorRegistry.registerMany([
  //   new AddTimestampPreprocessor(),
  //   new AuthTokenPreprocessor(),
  //   new RequestLoggerPreprocessor(),
  //   new UrlEncodePreprocessor(),
  // ]);
}

// 导出示例预处理器
export * from './example.js';

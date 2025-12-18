# API 请求预处理器功能实现总结

## 实现内容

已成功为 definesys-mcp 项目添加了完整的 API 请求预处理器功能，允许在发送 API 请求之前对请求数据进行自定义处理。

## 新增文件

### 核心文件

1. **`src/tools/api/types.ts`** (已修改)
   - 添加了 `RequestPreprocessor` 接口
   - 添加了 `RequestData` 接口
   - 添加了 `RequestPreprocessContext` 接口
   - 在 `ApiToolConfig` 中添加了 `preprocessor` 字段

2. **`src/tools/api/preprocessor.ts`** (新建)
   - 实现了 `PreprocessorRegistry` 类
   - 提供预处理器的注册、获取、注销等管理功能

3. **`src/tools/api/executor.ts`** (已修改)
   - 重构了请求构建流程
   - 添加了 `buildRequestData()` 方法
   - 添加了 `applyPreprocessor()` 方法
   - 添加了 `buildAxiosConfig()` 方法
   - 在执行请求前自动应用预处理器

### 示例文件

4. **`src/tools/api/preprocessors/example.ts`** (新建)
   - `AddTimestampPreprocessor` - 添加时间戳
   - `AuthTokenPreprocessor` - 添加认证令牌
   - `UrlEncodePreprocessor` - URL 编码
   - `RequestLoggerPreprocessor` - 请求日志
   - `DynamicBaseUrlPreprocessor` - 动态 URL
   - `AsyncTokenFetcherPreprocessor` - 异步令牌获取

5. **`src/tools/api/preprocessors/index.ts`** (新建)
   - 提供 `registerDefaultPreprocessors()` 函数
   - 导出所有示例预处理器

6. **`examples/preprocessor-usage.ts`** (新建)
   - 完整的使用示例代码
   - 演示各种高级用法

### 文档文件

7. **`docs/PREPROCESSOR_GUIDE.md`** (新建)
   - 详细的使用指南 (410+ 行)
   - API 参考文档
   - 最佳实践
   - 故障排查

8. **`docs/PREPROCESSOR_README.md`** (新建)
   - 快速入门指南
   - 常用场景示例

9. **`api-tools.json`** (已修改)
   - 添加了使用预处理器的示例配置

## 核心功能

### 1. RequestPreprocessor 接口

```typescript
export interface RequestPreprocessor {
  readonly name: string;
  preprocess(
    requestData: RequestData,
    context: RequestPreprocessContext
  ): RequestData | Promise<RequestData>;
}
```

### 2. RequestData 结构

可修改的请求数据包括：
- `url` - 请求 URL
- `query` - 查询参数
- `headers` - 请求头
- `body` - 请求体
- `pathParams` - 路径参数

### 3. PreprocessorRegistry

预处理器注册表提供：
- `register()` - 注册单个预处理器
- `registerMany()` - 批量注册
- `get()` - 获取预处理器
- `has()` - 检查是否存在
- `unregister()` - 注销预处理器
- `getAll()` - 获取所有已注册的名称
- `clear()` - 清空所有预处理器

## 使用流程

### 第一步：创建预处理器

```typescript
export class MyPreprocessor implements RequestPreprocessor {
  readonly name = 'my_preprocessor';

  preprocess(requestData: RequestData): RequestData {
    requestData.headers['X-Custom'] = 'value';
    return requestData;
  }
}
```

### 第二步：注册预处理器

```typescript
import { PreprocessorRegistry } from './tools/api';

PreprocessorRegistry.register(new MyPreprocessor());
```

### 第三步：在配置中使用

在 `api-tools.json` 中添加：

```json
{
  "name": "my_api",
  "preprocessor": "my_preprocessor",
  ...
}
```

## 技术特性

✅ **同步和异步支持** - 预处理器可以返回 `RequestData` 或 `Promise<RequestData>`

✅ **完整的请求数据访问** - 可以修改 URL、query、headers、body、pathParams

✅ **上下文信息** - 可以访问工具名称、原始参数、配置信息

✅ **错误处理** - 预处理器抛出的异常会被正确捕获和报告

✅ **日志支持** - 集成了完整的日志记录

✅ **类型安全** - 完整的 TypeScript 类型定义

## 内置示例预处理器

1. **AddTimestampPreprocessor** - 添加时间戳到请求
2. **AuthTokenPreprocessor** - 添加认证令牌
3. **UrlEncodePreprocessor** - URL 参数编码
4. **RequestLoggerPreprocessor** - 请求日志记录
5. **DynamicBaseUrlPreprocessor** - 动态 URL 切换
6. **AsyncTokenFetcherPreprocessor** - 异步获取令牌

## 高级用法示例

### 1. API 签名

```typescript
class ApiSignaturePreprocessor implements RequestPreprocessor {
  preprocess(requestData: RequestData): RequestData {
    const signature = generateSignature(requestData);
    requestData.headers['X-Signature'] = signature;
    return requestData;
  }
}
```

### 2. 请求限流

```typescript
class RateLimitPreprocessor implements RequestPreprocessor {
  async preprocess(requestData: RequestData): Promise<RequestData> {
    await this.waitIfNeeded();
    return requestData;
  }
}
```

### 3. 环境切换

```typescript
class EnvironmentSwitchPreprocessor implements RequestPreprocessor {
  preprocess(requestData: RequestData): RequestData {
    requestData.headers['X-Environment'] = this.currentEnv;
    return requestData;
  }
}
```

### 4. 组合预处理器

```typescript
class CompositePreprocessor implements RequestPreprocessor {
  constructor(private preprocessors: RequestPreprocessor[]) {}
  
  async preprocess(requestData: RequestData): Promise<RequestData> {
    let result = requestData;
    for (const p of this.preprocessors) {
      result = await p.preprocess(result, context);
    }
    return result;
  }
}
```

## 代码变更总结

### 修改的文件

- `src/tools/api/types.ts` - 添加预处理器类型定义
- `src/tools/api/executor.ts` - 集成预处理器执行逻辑
- `src/tools/api/index.ts` - 导出预处理器相关模块
- `api-tools.json` - 添加示例配置

### 新增的文件

- `src/tools/api/preprocessor.ts` - 预处理器注册表
- `src/tools/api/preprocessors/example.ts` - 示例预处理器
- `src/tools/api/preprocessors/index.ts` - 预处理器模块导出
- `docs/PREPROCESSOR_GUIDE.md` - 详细使用指南
- `docs/PREPROCESSOR_README.md` - 快速入门
- `examples/preprocessor-usage.ts` - 完整使用示例

## 与现有功能的集成

预处理器功能完美集成到现有的 API 工具系统中：

1. **不影响现有 API 配置** - 如果不指定 `preprocessor` 字段，行为与之前完全一致
2. **向后兼容** - 所有现有的 API 工具配置无需修改即可继续工作
3. **无侵入性** - 预处理器是可选的增强功能
4. **灵活配置** - 每个 API 工具可以独立选择使用哪个预处理器

## 测试建议

建议添加以下测试：

1. 预处理器基本功能测试
2. 同步/异步预处理器测试
3. 预处理器注册表测试
4. 请求数据修改测试
5. 错误处理测试
6. 多个预处理器组合测试

## 使用注意事项

1. **注册时机** - 必须在加载 API 配置之前注册预处理器
2. **命名唯一性** - 预处理器名称必须唯一
3. **错误处理** - 预处理器中的错误会导致整个请求失败
4. **性能考虑** - 避免在预处理器中执行耗时操作
5. **不要修改 context** - context 是只读的

## 下一步建议

1. 添加单元测试覆盖所有功能
2. 根据实际需求创建更多预处理器
3. 考虑添加预处理器链（多个预处理器按顺序执行）
4. 添加预处理器的配置验证
5. 考虑添加预处理器的热重载功能

## 总结

成功实现了一个完整、灵活、易用的 API 请求预处理器系统，包括：

- ✅ 完整的类型定义
- ✅ 预处理器注册管理
- ✅ 自动应用预处理器
- ✅ 丰富的示例代码
- ✅ 详细的文档
- ✅ 完整的错误处理
- ✅ 同步/异步支持
- ✅ 向后兼容

这个功能增强了 API 工具的灵活性和可扩展性，允许用户在不修改核心代码的情况下自定义请求处理逻辑。

/**
 * Schema 验证器
 */

import { z, type ZodSchema, ZodError } from 'zod';
import { SchemaValidationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * JSON Schema 转 Zod Schema 的辅助函数
 */
export class SchemaValidator {
  /**
   * 从 JSON Schema 创建 Zod Schema
   * 注意:这是一个简化的实现,仅支持基本类型
   */
  static createZodSchema(jsonSchema: Record<string, unknown>): ZodSchema {
    const type = jsonSchema.type as string;

    switch (type) {
      case 'object': {
        const properties = jsonSchema.properties as Record<string, unknown> || {};
        const required = (jsonSchema.required as string[]) || [];
        
        const shape: Record<string, ZodSchema> = {};
        
        for (const [key, prop] of Object.entries(properties)) {
          const propSchema = this.createZodSchema(prop as Record<string, unknown>);
          shape[key] = required.includes(key) ? propSchema : propSchema.optional();
        }
        
        return z.object(shape);
      }
      
      case 'array': {
        const items = jsonSchema.items as Record<string, unknown>;
        if (items) {
          return z.array(this.createZodSchema(items));
        }
        return z.array(z.unknown());
      }
      
      case 'string': {
        let schema = z.string();
        
        if (jsonSchema.minLength) {
          schema = schema.min(jsonSchema.minLength as number);
        }
        if (jsonSchema.maxLength) {
          schema = schema.max(jsonSchema.maxLength as number);
        }
        if (jsonSchema.pattern) {
          schema = schema.regex(new RegExp(jsonSchema.pattern as string));
        }
        if (jsonSchema.format === 'email') {
          schema = schema.email();
        }
        if (jsonSchema.format === 'url' || jsonSchema.format === 'uri') {
          schema = schema.url();
        }
        
        return schema;
      }
      
      case 'number':
      case 'integer': {
        let schema = type === 'integer' ? z.number().int() : z.number();
        
        if (jsonSchema.minimum !== undefined) {
          schema = schema.min(jsonSchema.minimum as number);
        }
        if (jsonSchema.maximum !== undefined) {
          schema = schema.max(jsonSchema.maximum as number);
        }
        
        return schema;
      }
      
      case 'boolean':
        return z.boolean();
      
      default:
        // 对于未知类型,使用 any
        logger.warn(`Unknown schema type: ${type}, using z.any()`);
        return z.any();
    }
  }

  /**
   * 验证输入数据
   */
  static validateInput(
    data: unknown,
    schema: Record<string, unknown>
  ): Record<string, unknown> {
    try {
      const zodSchema = this.createZodSchema(schema);
      return zodSchema.parse(data) as Record<string, unknown>;
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map(e => ({
          path: e.path.join('.'),
          message: e.message,
          code: e.code,
        }));
        
        throw new SchemaValidationError(
          `Input validation failed: ${errors.map(e => e.message).join(', ')}`,
          errors
        );
      }
      throw error;
    }
  }

  /**
   * 验证输出数据(宽松模式,只记录警告)
   */
  static validateOutput(
    data: unknown,
    schema: Record<string, unknown>
  ): boolean {
    try {
      const zodSchema = this.createZodSchema(schema);
      zodSchema.parse(data);
      return true;
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map(e => ({
          path: e.path.join('.'),
          message: e.message,
        }));
        
        logger.warn('Output validation failed', { errors });
        return false;
      }
      logger.warn('Output validation error', { error });
      return false;
    }
  }

  /**
   * 验证 JSON Schema 本身的有效性
   */
  static isValidSchema(schema: Record<string, unknown>): boolean {
    try {
      // 基本检查
      if (!schema.type) {
        return false;
      }
      
      // 尝试创建 Zod Schema
      this.createZodSchema(schema);
      return true;
    } catch {
      return false;
    }
  }
}

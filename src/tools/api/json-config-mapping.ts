/**
 * JSON配置文件映射关系
 * 
 * 该文件定义了环境变量key到JSON配置文件路径的映射关系
 * 使用方式：在.env中设置 MCP_JSON_CONFIG=kingdee_basic,kingdee_finance
 * 系统会根据映射关系加载对应的JSON配置文件
 */

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * JSON配置映射类型
 */
export interface JsonConfigMapping {
  /** 配置key */
  key: string;
  /** 配置名称 */
  name: string;
  /** 配置描述 */
  description: string;
  /** JSON文件路径（相对于json目录） */
  files: string[];
}

/**
 * 获取JSON文件的绝对路径
 */
export function getJsonFilePath(relativePath: string): string {
  return path.join(__dirname, 'json', relativePath);
}

/**
 * JSON配置映射表
 */
export const JSON_CONFIG_MAPPINGS: JsonConfigMapping[] = [
  // 金蝶云星空 - 基础管理
  {
    key: 'kingdee_basic',
    name: '金蝶云星空-基础管理',
    description: '基础资料、消息平台等基础管理功能',
    files: [
      'kingdee/kingdee_jichuguanli_jichuziliao.json',
      'kingdee/kingdee_jichuguanli_xiaoxipingtai.json',
    ],
  },
  
  // 金蝶云星空 - 财务会计
  {
    key: 'kingdee_finance',
    name: '金蝶云星空-财务会计',
    description: '总账、应收应付款管理、存货核算等财务会计功能',
    files: [
      'kingdee/kingdee_caiwukuaiji_zongzhang.json',
      'kingdee/kingdee_caiwukuaiji_yingshoukuanguanli.json',
      'kingdee/kingdee_caiwukuaiji_yingfukuanguanli.json',
      'kingdee/kingdee_caiwukuaiji_chunaguanli.json',
      'kingdee/kingdee_chengbenguanli_cunhuohesuan.json',
    ],
  },
  
  // 金蝶云星空 - 供应链管理
  {
    key: 'kingdee_scm',
    name: '金蝶云星空-供应链管理',
    description: '库存管理、销售管理、供应商管理、组织间结算等供应链功能',
    files: [
      'kingdee/kingdee_gongyinglianguanli_kucunguanli.json',
      'kingdee/kingdee_gongyinglianguanli_xiaoshouguanli.json',
      'kingdee/kingdee_gongyinglianguanli_gongyingshangguanli.json',
      'kingdee/kingdee_gongyinglianguanli_zuzhijianjiesuan.json',
    ],
  },
  
  // 金蝶云星空 - 生产制造
  {
    key: 'kingdee_manufacture',
    name: '金蝶云星空-生产制造',
    description: '生产管理、车间管理、工程数据管理等生产制造功能',
    files: [
      'kingdee/kingdee_shengchanzhizao_shengchanguanli.json',
      'kingdee/kingdee_shengchanzhizao_chejianguanli.json',
      'kingdee/kingdee_shengchanzhizao_gongchengshujuguanli.json',
    ],
  },
  
  // 金蝶云星空 - 税务管理
  {
    key: 'kingdee_tax',
    name: '金蝶云星空-税务管理',
    description: '发票管理等税务管理功能',
    files: [
      'kingdee/kingdee_shuiwuguanli_fapiaoguanli.json',
    ],
  },
  
  // 金蝶云星空 - 员工服务
  {
    key: 'kingdee_employee',
    name: '金蝶云星空-员工服务',
    description: '人人报销等员工服务功能',
    files: [
      'kingdee/kingdee_yuangongfuwu_renrenbaoxiao.json',
    ],
  },
  
  // 金蝶云星空 - 全部模块
  {
    key: 'kingdee_all',
    name: '金蝶云星空-全部模块',
    description: '所有金蝶云星空功能模块',
    files: [
      'kingdee/kingdee_jichuguanli_jichuziliao.json',
      'kingdee/kingdee_jichuguanli_xiaoxipingtai.json',
      'kingdee/kingdee_caiwukuaiji_zongzhang.json',
      'kingdee/kingdee_caiwukuaiji_yingshoukuanguanli.json',
      'kingdee/kingdee_caiwukuaiji_yingfukuanguanli.json',
      'kingdee/kingdee_caiwukuaiji_chunaguanli.json',
      'kingdee/kingdee_chengbenguanli_cunhuohesuan.json',
      'kingdee/kingdee_gongyinglianguanli_kucunguanli.json',
      'kingdee/kingdee_gongyinglianguanli_xiaoshouguanli.json',
      'kingdee/kingdee_gongyinglianguanli_gongyingshangguanli.json',
      'kingdee/kingdee_gongyinglianguanli_zuzhijianjiesuan.json',
      'kingdee/kingdee_shengchanzhizao_shengchanguanli.json',
      'kingdee/kingdee_shengchanzhizao_chejianguanli.json',
      'kingdee/kingdee_shengchanzhizao_gongchengshujuguanli.json',
      'kingdee/kingdee_shuiwuguanli_fapiaoguanli.json',
      'kingdee/kingdee_yuangongfuwu_renrenbaoxiao.json',
    ],
  },
];

/**
 * 根据key查找配置映射
 */
export function findConfigMapping(key: string): JsonConfigMapping | undefined {
  return JSON_CONFIG_MAPPINGS.find((mapping) => mapping.key === key);
}

/**
 * 获取所有可用的配置keys
 */
export function getAvailableConfigKeys(): string[] {
  return JSON_CONFIG_MAPPINGS.map((mapping) => mapping.key);
}

/**
 * 根据keys获取所有JSON文件路径（去重）
 */
export function getJsonFilePathsByKeys(keys: string[]): string[] {
  const allFiles = new Set<string>();
  
  for (const key of keys) {
    const mapping = findConfigMapping(key);
    if (mapping) {
      mapping.files.forEach((file) => {
        allFiles.add(getJsonFilePath(file));
      });
    }
  }
  
  return Array.from(allFiles);
}

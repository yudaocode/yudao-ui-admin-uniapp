import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 代码生成表定义分页 Request VO */
export interface CodegenTablePageReqVO extends PageParam {
  tableName?: string // 表名称，模糊匹配
  tableComment?: string // 表描述，模糊匹配
  className?: string // 实体，模糊匹配
  createTime?: string[] // 创建时间
}

/** 代码生成表定义 Response VO */
export interface CodegenTableRespVO {
  id: number // 编号
  scene: number // 生成场景，参见 CodegenSceneEnum 枚举
  tableName: string // 表名称
  tableComment: string // 表描述
  remark?: string // 备注
  moduleName: string // 模块名
  businessName: string // 业务名
  className: string // 类名称
  classComment: string // 类描述
  author: string // 作者
  templateType: number // 模板类型，参见 CodegenTemplateTypeEnum 枚举
  frontType?: number // 前端类型，参见 CodegenFrontTypeEnum 枚举
  parentMenuId?: number // 父菜单编号
  masterTableId?: number // 主表的编号
  subJoinColumnId?: number // 子表关联主表的字段编号
  subJoinMany?: boolean // 主表与子表是否一对多
  treeParentColumnId?: number // 树表的父字段编号
  treeNameColumnId?: number // 树表的名字字段编号
  dataSourceConfigId: number // 数据源配置的编号
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** 代码生成表定义创建/修改 Request VO */
export interface CodegenTableSaveReqVO {
  id?: number // 编号
  scene: number // 生成场景，参见 CodegenSceneEnum 枚举
  tableName: string // 表名称
  tableComment: string // 表描述
  remark?: string // 备注
  moduleName: string // 模块名
  businessName: string // 业务名
  className: string // 类名称
  classComment: string // 类描述
  author: string // 作者
  templateType: number // 模板类型，参见 CodegenTemplateTypeEnum 枚举
  frontType: number // 前端类型，参见 CodegenFrontTypeEnum 枚举
  parentMenuId?: number // 父菜单编号
  masterTableId?: number // 主表的编号
  subJoinColumnId?: number // 子表关联主表的字段编号
  subJoinMany?: boolean // 主表与子表是否一对多
  treeParentColumnId?: number // 树表的父字段编号
  treeNameColumnId?: number // 树表的名字字段编号
}

/** 代码生成字段定义 Response VO */
export interface CodegenColumnRespVO {
  id: number // 编号
  tableId: number // 表编号
  columnName: string // 字段名
  dataType: string // 字段类型
  columnComment: string // 字段描述
  nullable: boolean // 是否允许为空
  primaryKey: boolean // 是否主键
  ordinalPosition: number // 排序
  javaType: string // Java 属性类型
  javaField: string // Java 属性名
  dictType?: string // 字典类型
  example?: string // 数据示例
  createOperation: boolean // 是否为 Create 创建操作的字段
  updateOperation: boolean // 是否为 Update 更新操作的字段
  listOperation: boolean // 是否为 List 查询操作的字段
  listOperationCondition: string // List 查询操作的条件类型，参见 CodegenColumnListConditionEnum 枚举
  listOperationResult: boolean // 是否为 List 查询操作的返回字段
  htmlType: string // 显示类型
  createTime: Date // 创建时间
}

/** 代码生成字段定义创建/修改 Request VO */
export interface CodegenColumnSaveReqVO {
  id?: number // 编号
  tableId: number // 表编号
  columnName: string // 字段名
  dataType: string // 字段类型
  columnComment: string // 字段描述
  nullable: boolean // 是否允许为空
  primaryKey: boolean // 是否主键
  ordinalPosition: number // 排序
  javaType: string // Java 属性类型
  javaField: string // Java 属性名
  dictType?: string // 字典类型
  example?: string // 数据示例
  createOperation: boolean // 是否为 Create 创建操作的字段
  updateOperation: boolean // 是否为 Update 更新操作的字段
  listOperation: boolean // 是否为 List 查询操作的字段
  listOperationCondition: string // List 查询操作的条件类型，参见 CodegenColumnListConditionEnum 枚举
  listOperationResult: boolean // 是否为 List 查询操作的返回字段
  htmlType: string // 显示类型
}

/** 代码生成表和字段的明细 Response VO */
export interface CodegenDetailRespVO {
  table: CodegenTableRespVO // 表定义
  columns: CodegenColumnRespVO[] // 字段定义
}

/** 代码生成表和字段的修改 Request VO */
export interface CodegenUpdateReqVO {
  table: CodegenTableSaveReqVO // 表定义
  columns: CodegenColumnSaveReqVO[] // 字段定义
}

/** 基于数据库的表结构，创建代码生成器的表和字段定义 Request VO */
export interface CodegenCreateListReqVO {
  dataSourceConfigId: number // 数据源配置的编号
  tableNames: string[] // 表名数组
}

/** 代码生成预览 Response VO */
export interface CodegenPreviewRespVO {
  filePath: string // 文件路径
  code: string // 代码
}

/** 数据库的表定义 Response VO */
export interface DatabaseTableRespVO {
  name: string // 表名称
  comment: string // 表描述
}

/** 获得代码生成表定义分页 */
export function getCodegenTablePage(params: CodegenTablePageReqVO) {
  return http.get<PageResult<CodegenTableRespVO>>('/infra/codegen/table/page', params)
}

/** 获得代码生成表和字段的明细 */
export function getCodegenDetail(tableId: number) {
  return http.get<CodegenDetailRespVO>(`/infra/codegen/detail?tableId=${tableId}`)
}

/** 基于数据库的表结构，同步数据库的表和字段定义 */
export function syncCodegenFromDB(tableId: number) {
  return http.put<boolean>(`/infra/codegen/sync-from-db?tableId=${tableId}`)
}

/** 预览生成代码 */
export function previewCodegen(tableId: number) {
  return http.get<CodegenPreviewRespVO[]>(`/infra/codegen/preview?tableId=${tableId}`)
}

/** 删除代码生成表定义 */
export function deleteCodegenTable(tableId: number) {
  return http.delete<boolean>(`/infra/codegen/delete?tableId=${tableId}`)
}

/** 更新代码生成表和字段定义 */
export function updateCodegenTable(data: CodegenUpdateReqVO) {
  return http.put<boolean>('/infra/codegen/update', data)
}

/** 获得数据库自带的表定义列表（已导入的会被后端过滤） */
export function getDatabaseTableList(params: { dataSourceConfigId: number, name?: string, comment?: string }) {
  return http.get<DatabaseTableRespVO[]>('/infra/codegen/db/table/list', params)
}

/** 基于数据库的表结构，创建代码生成器的表和字段定义 */
export function createCodegenList(data: CodegenCreateListReqVO) {
  return http.post<number[]>('/infra/codegen/create-list', data)
}

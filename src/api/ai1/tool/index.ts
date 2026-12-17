import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 工具分页 Request VO */
export interface AiToolPageReqVO extends PageParam {
  name?: string // 名称，模糊匹配
  category?: string // 分类
  type?: number // 工具类型，参见 AiScriptTypeEnum 枚举
  status?: number // 状态，参见 CommonStatusEnum 枚举
  publicStatus?: boolean // 是否公开
}

/** AI 工具新增/修改 Request VO */
export interface AiToolSaveReqVO {
  id?: number // 编号
  code: string // 工具标识，对模型暴露的函数名
  name: string // 工具名称
  description: string // 工具描述，发给模型
  category?: string // 工具分类
  type: number // 工具类型，参见 AiScriptTypeEnum 枚举
  inputSchema?: string // 入参 JSON Schema
  outputSchema?: string // 出参 JSON Schema
  beanName?: string // Spring Bean 名称，内置工具必填
  scriptCode?: string // 脚本代码，Groovy、JavaScript 工具必填
  needConfirm: boolean // 调用前是否需要用户确认
  status: number // 状态，参见 CommonStatusEnum 枚举
  version?: string // 版本号
}

/** AI 工具 Response VO */
export interface AiToolRespVO {
  id: number // 编号
  code: string // 工具标识
  name: string // 工具名称
  description?: string // 工具描述
  category?: string // 工具分类
  type: number // 工具类型，参见 AiScriptTypeEnum 枚举
  inputSchema?: string // 入参 JSON Schema
  outputSchema?: string // 出参 JSON Schema
  beanName?: string // Spring Bean 名称
  scriptCode?: string // 脚本代码；只有所有者能回显
  needConfirm: boolean // 调用前是否需要用户确认
  status: number // 状态，参见 CommonStatusEnum 枚举
  userId?: number // 创建用户编号
  publicStatus?: boolean // 是否公开到市场
  version?: string // 版本号
  agentNames?: string[] // 引用的 Agent 名称列表
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** AI 工具试运行 Response VO */
export interface AiToolTestRespVO {
  success: boolean // 是否执行成功
  result?: string // 执行结果；失败时为错误信息
  elapsedMs: number // 耗时，单位：毫秒
}

/** 查询工具分页 */
export function getToolPage(params: AiToolPageReqVO) {
  return http.get<PageResult<AiToolRespVO>>('/ai1/tool/page', params)
}

/** 查询【我的】工具分页 */
export function getToolMyPage(params: AiToolPageReqVO) {
  return http.get<PageResult<AiToolRespVO>>('/ai1/tool/my-page', params)
}

/** 查询工具市场分页 */
export function getToolMarketPage(params: AiToolPageReqVO) {
  return http.get<PageResult<AiToolRespVO>>('/ai1/tool/market-page', params)
}

/** 查询工具 */
export function getTool(id: number) {
  return http.get<AiToolRespVO>(`/ai1/tool/get?id=${id}`)
}

/** 查询【我的】工具 */
export function getToolMy(id: number) {
  return http.get<AiToolRespVO>(`/ai1/tool/get-my?id=${id}`)
}

/** 查询工具精简列表 */
export function getSimpleToolList() {
  return http.get<AiToolRespVO[]>('/ai1/tool/simple-list')
}

/** 查询内置工具可绑定的 Bean 名称列表 */
export function getToolBeanNameList() {
  return http.get<string[]>('/ai1/tool/bean-name-list')
}

/** 新增【我的】工具 */
export function createToolMy(data: AiToolSaveReqVO) {
  return http.post<number>('/ai1/tool/create-my', data)
}

/** 更新【我的】工具 */
export function updateToolMy(data: AiToolSaveReqVO) {
  return http.put<boolean>('/ai1/tool/update-my', data)
}

/** 删除【我的】工具 */
export function deleteToolMy(id: number) {
  return http.delete<boolean>(`/ai1/tool/delete-my?id=${id}`)
}

/** 试运行【我的】工具：按已保存的配置执行；args 为入参 JSON 字符串 */
export function testToolMy(id: number, args?: string) {
  return http.post<AiToolTestRespVO>('/ai1/tool/test-my', { id, arguments: args })
}

/** 更新工具公开状态 */
export function updateToolPublicStatus(id: number, publicStatus: boolean) {
  return http.put<boolean>('/ai1/tool/update-public-status', undefined, { id, publicStatus })
}

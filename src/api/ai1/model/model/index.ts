import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 模型 */
export interface AiModel {
  id?: number // 编号
  providerId?: number // 模型供应商编号
  name?: string // 模型名字
  description?: string // 模型简介
  iconUrl?: string // 模型图标地址
  model?: string // 模型标识
  platform?: string // 模型平台
  type?: number // 模型类型
  sort?: number // 排序
  status?: number // 状态
  temperature?: number // 温度参数
  maxTokens?: number // 单条回复的最大 Token 数量
  inputModalities?: string[] // 输入模态数组
  reasoningConfig?: AiModelReasoningConfig // 思考配置；为空表示未配置，simple-list 不返回
  createTime?: string // 创建时间
}

/** AI 模型的思考配置 */
export interface AiModelReasoningConfig {
  levels: AiModelReasoningLevel[] // 档位数组，从低到高；为空表示清空
  defaultLevel?: string // 默认档位
}

/** AI 模型的思考档位 */
export interface AiModelReasoningLevel {
  level: string // 档位值
  options: Record<string, unknown> // 思考参数
}

/** 查询模型分页 */
export function getModelPage(params: PageParam) {
  return http.get<PageResult<AiModel>>('/ai1/model/page', params)
}

/** 获得模型列表 */
export function getModelSimpleList(type?: number, platform?: string) {
  return http.get<AiModel[]>('/ai1/model/simple-list', { type, platform })
}

/** 查询模型详情 */
export function getModel(id: number) {
  return http.get<AiModel>(`/ai1/model/get?id=${id}`)
}

/** 新增模型 */
export function createModel(data: AiModel) {
  return http.post<number>('/ai1/model/create', data)
}

/** 修改模型 */
export function updateModel(data: AiModel) {
  return http.put<boolean>('/ai1/model/update', data)
}

/** 删除模型 */
export function deleteModel(id: number) {
  return http.delete<boolean>(`/ai1/model/delete?id=${id}`)
}

/** AI 模型验证结果 */
export interface AiModelTest {
  success: boolean // 是否验证通过
  type: number // 模型类型
  message: string // 结果说明，失败时为根因
  elapsedMs?: number // 耗时，单位：毫秒
  dimension?: number // 向量维度，仅嵌入模型
}

/** 验证模型：按类型实际调用一次（对话、嵌入、重排），文字识别只校验配置 */
export function testModel(id: number) {
  return http.post<AiModelTest>(`/ai1/model/test?id=${id}`)
}

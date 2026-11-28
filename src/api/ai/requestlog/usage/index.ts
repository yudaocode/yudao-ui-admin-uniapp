import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'
import { downloadApiFile } from '@/utils/download'

/** AI 用量筛选条件 */
export interface UsageQuery {
  agentId?: number // Agent 编号
  modelId?: number // 模型编号
  userId?: number // 用户编号
  beginTime?: string[] // 时间范围
}

/** 明细维度 */
export type UsageDimension = 'user' | 'agent' | 'model' | 'date'

/** 趋势粒度 */
export type UsageGranularity = 'day' | 'hour'

/** AI 用量汇总 */
export interface UsageSummary {
  activeUserCount: number // 活跃用户数：产生模型请求的去重用户
  sessionCount: number // 会话数：产生模型请求的去重会话
  messageCount: number // 消息数（用户与助手合计）
  requestCount: number // 请求数
  successCount: number // 成功数
  failCount: number // 失败数
  cancelCount: number // 取消数
  inputTokens?: number // 输入 Token
  outputTokens?: number // 输出 Token
  totalTokens?: number // 合计 Token
  knownUsageCount: number // 用量已知条数
  unknownUsageCount: number // 用量未知条数
  avgDuration?: number // 成功请求平均耗时，单位：毫秒
}

/** AI 用量趋势点 */
export interface UsageTrend {
  time: string // yyyy-MM-dd 或 yyyy-MM-dd HH:00
  activeUserCount: number // 活跃用户数
  sessionCount: number // 会话数
  messageCount: number // 消息数
  requestCount: number // 请求数
  failCount: number // 失败数
  inputTokens?: number // 输入 Token
  outputTokens?: number // 输出 Token
  totalTokens?: number // 合计 Token
}

/** AI 用量明细 */
export interface UsageDetail {
  userId?: number // 用户编号
  userNickname?: string // 用户昵称
  agentId?: number // Agent 编号
  agentName?: string // Agent 名称
  modelId?: number // 模型编号
  modelName?: string // 模型名称
  date?: string // 日期
  sessionCount: number // 会话数
  messageCount: number // 消息数
  requestCount: number // 请求数
  failCount: number // 失败数
  inputTokens?: number // 输入 Token
  outputTokens?: number // 输出 Token
  totalTokens?: number // 合计 Token
  avgDuration?: number // 平均耗时，单位：毫秒
  lastUsedTime?: string // 最近使用时间
}

// 注意：以下地址严格保留冻结 Vue3 契约 /ai/usage/*；当前本地后端提供的是 /ai/request-log/usage-*，两者不兼容，由验收单独处理

/** 获得用量汇总 */
export function getUsageSummary(params: UsageQuery) {
  return http.get<UsageSummary>('/ai/usage/summary', params)
}

/** 获得用量趋势 */
export function getUsageTrendList(params: UsageQuery & { granularity: UsageGranularity }) {
  return http.get<UsageTrend[]>('/ai/usage/trend', params)
}

/** 获得用量明细分页 */
export function getUsagePage(params: UsageQuery & { dimension: UsageDimension } & PageParam) {
  return http.get<PageResult<UsageDetail>>('/ai/usage/page', params)
}

/** 导出用量明细 Excel：下载工具内部区分 H5 与小程序 */
export function exportUsage(params: UsageQuery & { dimension: UsageDimension }) {
  return downloadApiFile('/ai/usage/export-excel', params, '用量明细.xls')
}

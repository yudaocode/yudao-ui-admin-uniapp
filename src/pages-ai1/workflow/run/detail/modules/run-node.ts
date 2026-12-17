import type { AiWorkflowRunNodeSummaryRespVO } from '@/api/ai1/workflow/run'
import type { WorkflowGraph } from '@/pages-ai1/workflow/utils'

import { getDictObj } from '@/hooks/useDict'
import { getGraphNodeLabel, getOrderedGraphNodes } from '@/pages-ai1/workflow/utils'
import { DICT_TYPE } from '@/utils/constants'

/** 运行详情的节点行：运行摘要字段为空表示节点没有运行记录；循环体内的节点每轮一行 */
export interface WorkflowRunNodeRow extends Partial<AiWorkflowRunNodeSummaryRespVO> {
  rowKey: string // 行编号：节点编号#轮次
  nodeKey: string // 图中的节点编号
  nodeType: string // 节点类型；图中找不到该节点时为空串
  label: string // 节点名称；图中找不到该节点时显示节点编号
  depth: number // 循环嵌套层级，用于缩进
}

/** 确认节点表单字段：挂起时写入节点输入的 fields */
export interface WorkflowRunConfirmField {
  name: string // 字段名，也是输出字段
  label?: string // 显示名称，空则用字段名
  type?: string // text、textarea、number、boolean、select，空为 text
  required?: boolean // 是否必填
  options?: string[] // 单选的可选值
}

const STATUS_COLORS: Record<string, string> = {
  primary: '#1677ff',
  success: '#52c41a',
  danger: '#f5222d',
  warning: '#faad14',
  info: '#bfbfbf',
} // 节点运行状态字典颜色 → 卡片左边框颜色

/** 行编号：节点编号#轮次，循环外的轮次为 -1 */
export function getRunNodeRowKey(nodeKey: string, iterationIndex?: number) {
  return `${nodeKey}#${iterationIndex ?? -1}`
}

/** 组装节点行：已执行的节点按开始时间在前，未执行的节点按图中顺序在后 */
export function buildRunNodeRows(graph?: WorkflowGraph, summaries?: AiWorkflowRunNodeSummaryRespVO[]): WorkflowRunNodeRow[] {
  const ordered = graph ? getOrderedGraphNodes(graph) : []
  const graphNodes = new Map(ordered.map(item => [item.node.id, item]))
  const toRow = (nodeKey: string, summary?: AiWorkflowRunNodeSummaryRespVO): WorkflowRunNodeRow => {
    const item = graphNodes.get(nodeKey)
    return {
      ...summary,
      rowKey: getRunNodeRowKey(nodeKey, summary?.iterationIndex),
      nodeKey,
      nodeType: item?.node.type ?? '',
      label: item ? getGraphNodeLabel(item.node) : nodeKey,
      depth: item?.depth ?? 0,
    }
  }
  const executed = (summaries || []).map(summary => toRow(summary.nodeKey, summary))
  const executedKeys = new Set(executed.map(row => row.nodeKey))
  const pending = ordered.filter(item => !executedKeys.has(item.node.id)).map(item => toRow(item.node.id))
  return [...executed, ...pending]
}

/** 节点运行状态对应的颜色；没有运行状态或字典无颜色时为浅灰 */
export function getRunNodeStatusColor(status?: number) {
  if (status === undefined || status === null) {
    return STATUS_COLORS.info
  }
  const colorType = getDictObj(DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS, status)?.colorType
  return STATUS_COLORS[colorType || ''] || STATUS_COLORS.info
}

/** 生图节点输出中的图片地址 */
export function getRunImageUrl(outputs?: Record<string, any> | null) {
  return typeof outputs?.url === 'string' && outputs.url ? outputs.url : undefined
}

/** 语音合成、生成音乐、生成视频节点输出中的文件地址：只播放 http(s) 地址 */
export function getRunMediaUrl(outputs?: Record<string, any> | null) {
  return typeof outputs?.url === 'string' && /^https?:\/\//i.test(outputs.url) ? outputs.url : undefined
}

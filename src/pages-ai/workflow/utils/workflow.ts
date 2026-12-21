import type { AiWorkflowResourceNames } from '@/api/ai/workflow'

import { CommonStatusEnum } from '@/utils/constants'

export const WORKFLOW_PUBLISHED_OPTIONS = [
  { label: '已发布', value: true },
  { label: '未发布', value: false },
] // 发布状态的搜索选项

export const WORKFLOW_PUBLIC_STATUS_OPTIONS = [
  { label: '已公开', value: true },
  { label: '未公开', value: false },
] // 公开状态的搜索选项

export const WORKFLOW_PUBLISH_REMARK_MAX_LENGTH = 512 // 发布说明的长度上限，与后端一致

export const WORKFLOW_COPY_NAME_SUFFIX = ' 副本' // 复制时名称的后缀

export const WORKFLOW_NAME_MAX_LENGTH = 255 // 名称的长度上限

/** 是否可以正式运行：启用并且已发布 */
export function isWorkflowRunnable(workflow?: { status?: number, version?: number | null }) {
  return !!workflow && workflow.status === CommonStatusEnum.ENABLE && !!workflow.version
}

/** 运行类型：有版本号为正式运行，否则为草稿调试 */
export function getWorkflowRunTypeLabel(version?: number | null) {
  return version ? `正式运行 v${version}` : '草稿调试'
}

/** 从工作流详情或版本响应中只取引用资源的名称，供画布摘要显示 */
export function pickWorkflowResourceNames(data?: AiWorkflowResourceNames): AiWorkflowResourceNames {
  return {
    models: data?.models,
    agents: data?.agents,
    knowledges: data?.knowledges,
    mcps: data?.mcps,
    tools: data?.tools,
    channels: data?.channels,
  }
}

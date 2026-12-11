import type { UserSimpleBaseVO } from '@/api/bpm/process-instance'
import { http } from '@/http/http'

/** 流程评论关联的任务 */
export interface BpmCommentTask {
  id: string // 任务编号
  name: string // 任务名称
  taskDefinitionKey: string // 任务定义的标识
}

/** 流程评论 Response VO */
export interface BpmCommentRespVO {
  id: string // 评论编号
  taskId?: string // 任务编号
  task?: BpmCommentTask // 关联的任务
  processInstanceId: string // 流程实例编号
  type: string // 评论类型，参见 BpmCommentTypeEnum 枚举
  message: string // 评论内容
  createTime: Date | string // 评论时间
  user?: UserSimpleBaseVO // 评论用户
}

/** 流程评论创建 Request VO */
export interface BpmCommentCreateReqVO {
  taskId: string // 任务编号
  message: string // 评论内容
}

/** 查询指定流程实例的评论列表 */
export function getCommentListByProcessInstanceId(processInstanceId: string) {
  return http.get<BpmCommentRespVO[]>('/bpm/comment/list-by-process-instance-id', { processInstanceId })
}

/** 新增流程评论 */
export function createComment(taskId: string, message: string) {
  const data: BpmCommentCreateReqVO = { taskId, message }
  return http.post<boolean>('/bpm/comment/create', data)
}

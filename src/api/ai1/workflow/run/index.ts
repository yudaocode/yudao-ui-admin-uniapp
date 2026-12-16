import { http } from '@/http/http'

/** AI 工作流运行 Response VO */
export interface AiWorkflowRunRespVO {
  id: number // 运行编号
  workflowId: number // 工作流编号
  workflowName?: string // 工作流名称；工作流已删除时为空
  status: number // 状态，参见 AiWorkflowRunStatusEnum 枚举
  userId?: number // 触发用户编号
  inputs?: Record<string, any> // 调用参数
  outputs?: Record<string, any> // 结束节点输出，仅成功时有值
  errorMessage?: string // 失败原因
  startTime: Date // 开始时间
  endTime?: Date // 结束时间；运行中为空
  duration?: number // 耗时，单位：毫秒；运行中为空
  createTime: Date // 创建时间
}

/** AI 工作流调试 Request VO */
export interface AiWorkflowRunDebugReqVO {
  workflowId: number // 工作流编号，运行记录关联该工作流
  graph: string // 当前画布的图 JSON，可以是未保存的修改
  inputs?: Record<string, any> // 调用参数
}

/** AI 工作流运行 Request VO */
export interface AiWorkflowRunCreateReqVO {
  workflowId: number // 工作流编号
  inputs?: Record<string, any> // 调用参数
}

/** 调试 AI 工作流：运行当前画布，返回运行编号 */
export function debugWorkflowRun(data: AiWorkflowRunDebugReqVO) {
  return http.post<number>('/ai1/workflow/run/debug', data)
}

/** 运行已保存的 AI 工作流，返回运行编号 */
export function createWorkflowRun(data: AiWorkflowRunCreateReqVO) {
  return http.post<number>('/ai1/workflow/run/create', data)
}

/** 查询 AI 工作流运行 */
export function getWorkflowRun(id: number) {
  return http.get<AiWorkflowRunRespVO>(`/ai1/workflow/run/get?id=${id}`)
}

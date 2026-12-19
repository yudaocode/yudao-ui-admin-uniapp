import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 工作流运行分页 Request VO */
export interface AiWorkflowRunPageReqVO extends PageParam {
  workflowId?: number // 工作流编号；为空时查看全部
  status?: number // 状态，参见 AiWorkflowRunStatusEnum 枚举
  debug?: boolean // 运行类型：true 草稿调试，false 正式运行
  startTime?: string[] // 开始时间
}

/** AI 工作流节点运行摘要 Response VO：没有记录的节点即未执行 */
export interface AiWorkflowRunNodeSummaryRespVO {
  nodeKey: string // 图中的节点编号
  iterationIndex?: number // 循环轮次，从 0 开始；循环外为 -1。循环体内的节点每轮一条
  status: number // 节点状态，参见 AiWorkflowNodeRunStatusEnum 枚举
  errorMessage?: string | null // 失败、取消原因
  retryCount?: number // 已重试次数
  startTime: Date // 开始时间
  endTime?: Date | null // 结束时间；运行中为空
  duration?: number | null // 耗时，单位：毫秒；运行中为空
}

/** AI 工作流节点运行 Response VO：解析引用后的输入与输出 */
export interface AiWorkflowRunNodeRespVO {
  nodeKey: string // 图中的节点编号
  iterationIndex?: number // 循环轮次，从 0 开始；循环外为 -1
  status: number // 节点状态，参见 AiWorkflowNodeRunStatusEnum 枚举
  errorMessage?: string | null // 失败、取消原因
  retryCount?: number // 已重试次数
  startTime: Date // 开始时间
  endTime?: Date | null // 结束时间；运行中为空
  duration?: number | null // 耗时，单位：毫秒；运行中为空
  nodeName?: string // 快照中节点 data.name
  nodeType: string // 快照中节点 type，参见 AiWorkflowNodeTypeEnum 枚举
  inputs?: Record<string, unknown> | null // 输入，完整保存
  outputs?: Record<string, unknown> | null // 输出，完整保存
}

/** AI 工作流运行 Response VO */
export interface AiWorkflowRunRespVO {
  id: number // 运行编号
  workflowId: number // 工作流编号
  workflowName?: string | null // 工作流名称；工作流已删除时为空
  version?: number | null // 版本号：正式运行使用的工作流版本；为空表示草稿调试
  status: number // 状态，参见 AiWorkflowRunStatusEnum 枚举
  userId?: number | null // 触发用户编号
  inputs?: Record<string, unknown> | null // 调用参数；分页不返回
  outputs?: Record<string, unknown> | null // 结束节点输出，仅成功时有值；分页不返回
  errorMessage?: string | null // 失败原因
  startTime: Date // 开始时间
  endTime?: Date | null // 结束时间；运行中为空
  duration?: number | null // 耗时，单位：毫秒；运行中为空
  createTime: Date // 创建时间
  nodes?: AiWorkflowRunNodeSummaryRespVO[] // 节点摘要，按开始时间升序；仅查询单个运行时返回
}

/** AI 工作流调试 Request VO */
export interface AiWorkflowRunDebugReqVO {
  workflowId: number // 工作流编号，运行记录关联该工作流
  graph: string // 当前画布的图 JSON，可以是未保存的修改
  inputs?: Record<string, any> // 调用参数
}

/** AI 工作流单节点试跑 Request VO：按当前画布只执行一个节点，上游输出手填；不落运行记录 */
export interface AiWorkflowNodeDebugReqVO {
  workflowId: number // 工作流编号，工作流需已保存
  graph: string // 当前画布的图 JSON
  nodeKey: string // 试跑的节点编号
  state: Record<string, any> // 手填的上游输出：key 为节点编号，value 为该节点的输出
}

/** AI 工作流单节点试跑 Response VO */
export interface AiWorkflowNodeDebugRespVO {
  status: number // 节点状态，参见 AiWorkflowNodeRunStatusEnum 枚举：成功或失败
  inputs?: Record<string, unknown> | null // 解析引用后的输入
  outputs?: Record<string, unknown> | null // 输出，仅成功时有值
  errorMessage?: string | null // 失败原因
  duration: number // 耗时，单位：毫秒
}

/** AI 工作流人工确认 Request VO：第一个有效提交生效并从挂起处继续 */
export interface AiWorkflowRunConfirmReqVO {
  runId: number // 运行编号
  nodeKey: string // 等待确认的节点编号
  iterationIndex?: number // 循环轮次；循环外为 -1
  values?: Record<string, any> // 表单值，key 为字段名
}

/** AI 工作流运行 Request VO：运行工作流的线上版本 */
export interface AiWorkflowRunCreateReqVO {
  workflowId: number // 工作流编号
  inputs?: Record<string, any> // 调用参数
}

/** 调试 AI 工作流：运行当前画布，返回运行编号 */
export function debugWorkflowRun(data: AiWorkflowRunDebugReqVO) {
  return http.post<number>('/ai/workflow/run/debug', data)
}

/** 单节点试跑 AI 工作流，同步返回这个节点的输入输出 */
export function debugWorkflowNode(data: AiWorkflowNodeDebugReqVO) {
  return http.post<AiWorkflowNodeDebugRespVO>('/ai/workflow/run/debug-node', data)
}

/** 正式运行 AI 工作流的线上版本，返回运行编号 */
export function createWorkflowRun(data: AiWorkflowRunCreateReqVO) {
  return http.post<number>('/ai/workflow/run/create', data)
}

/** 停止 AI 工作流运行 */
export function stopWorkflowRun(id: number) {
  return http.post<boolean>(`/ai/workflow/run/stop?id=${id}`)
}

/** 提交 AI 工作流人工确认 */
export function confirmWorkflowRun(data: AiWorkflowRunConfirmReqVO) {
  return http.post<boolean>('/ai/workflow/run/confirm', data)
}

/** 查询 AI 工作流运行（含节点摘要） */
export function getWorkflowRun(id: number) {
  return http.get<AiWorkflowRunRespVO>(`/ai/workflow/run/get?id=${id}`)
}

/** 查询 AI 工作流运行使用的图（JSON 字符串） */
export function getWorkflowRunGraph(id: number) {
  return http.get<string>(`/ai/workflow/run/get-graph?id=${id}`)
}

/** 查询 AI 工作流节点运行的输入输出快照；循环体内的节点按轮次查询 */
export function getWorkflowRunNode(runId: number, nodeKey: string, iterationIndex?: number) {
  return http.get<AiWorkflowRunNodeRespVO>('/ai/workflow/run/get-node', { runId, nodeKey, iterationIndex })
}

/** 查询 AI 工作流运行分页 */
export function getWorkflowRunPage(params: AiWorkflowRunPageReqVO) {
  return http.get<PageResult<AiWorkflowRunRespVO>>('/ai/workflow/run/page', params)
}

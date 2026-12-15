import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 工作流分页 Request VO */
export interface AiWorkflowPageReqVO extends PageParam {
  name?: string // 名称
  code?: string // 标识
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** AI 工作流新增/修改 Request VO */
export interface AiWorkflowSaveReqVO {
  id?: number // 编号
  code: string // 工作流标识
  name: string // 工作流名称
  remark?: string // 备注
  graph: string // 工作流模型
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI 工作流 Response VO */
export interface AiWorkflowRespVO {
  id: number // 编号
  code: string // 工作流标识
  name: string // 工作流名称
  remark: string // 备注
  status: number // 状态，参见 CommonStatusEnum 枚举
  graph: string // 工作流模型 JSON
  createTime: Date // 创建时间
}

/** AI 工作流测试请求 */
export interface WorkflowTestReq {
  id?: number // 工作流编号
  graph?: string // 工作流模型
  params: Record<string, any> // 调用参数
}

/** 查询 AI 工作流分页 */
export function getWorkflowPage(params: AiWorkflowPageReqVO) {
  return http.get<PageResult<AiWorkflowRespVO>>('/ai1/workflow/page', params)
}

/** 查询 AI 工作流 */
export function getWorkflow(id: number) {
  return http.get<AiWorkflowRespVO>(`/ai1/workflow/get?id=${id}`)
}

/** 新增 AI 工作流 */
export function createWorkflow(data: AiWorkflowSaveReqVO) {
  return http.post<number>('/ai1/workflow/create', data)
}

/** 更新 AI 工作流 */
export function updateWorkflow(data: AiWorkflowSaveReqVO) {
  return http.put<boolean>('/ai1/workflow/update', data)
}

/** 删除 AI 工作流 */
export function deleteWorkflow(id: number) {
  return http.delete<boolean>(`/ai1/workflow/delete?id=${id}`)
}

/** 测试工作流 */
export function testWorkflow(data: WorkflowTestReq) {
  return http.post<unknown>('/ai1/workflow/test', data)
}

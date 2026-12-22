import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const baseUrl = '/bpm/process-expression'

/** 流程表达式分页 Request VO */
export interface BpmProcessExpressionPageReqVO extends PageParam {
  name?: string // 表达式名字
  status?: number // 表达式状态
  createTime?: string[] // 创建时间
}

/** 流程表达式创建/修改 Request VO */
export interface BpmProcessExpressionSaveReqVO {
  id?: number // 编号
  name: string // 表达式名字
  status: number // 表达式状态
  expression: string // 表达式
}

/** 流程表达式 Response VO */
export interface BpmProcessExpressionRespVO {
  id: number // 编号
  name: string // 表达式名字
  status: number // 表达式状态
  expression: string // 表达式
  createTime: Date // 创建时间
}

/** 查询流程表达式分页 */
export function getProcessExpressionPage(params: BpmProcessExpressionPageReqVO) {
  return http.get<PageResult<BpmProcessExpressionRespVO>>(`${baseUrl}/page`, params)
}

/** 查询流程表达式 */
export function getProcessExpression(id: number) {
  return http.get<BpmProcessExpressionRespVO | null>(`${baseUrl}/get?id=${id}`)
}

/** 新增流程表达式 */
export function createProcessExpression(data: BpmProcessExpressionSaveReqVO) {
  return http.post<number>(`${baseUrl}/create`, data)
}

/** 更新流程表达式 */
export function updateProcessExpression(data: BpmProcessExpressionSaveReqVO) {
  return http.put<boolean>(`${baseUrl}/update`, data)
}

/** 删除流程表达式 */
export function deleteProcessExpression(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete?id=${id}`)
}

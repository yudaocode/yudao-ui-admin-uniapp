import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const baseUrl = '/bpm/process-listener'

/** 流程监听器分页 Request VO */
export interface BpmProcessListenerPageReqVO extends PageParam {
  name?: string // 监听器名字
  type?: string // 监听器类型
  event?: string // 监听事件
  status?: number // 监听器状态
}

/** 流程监听器创建/修改 Request VO */
export interface BpmProcessListenerSaveReqVO {
  id?: number // 编号
  name: string // 监听器名字
  type: string // 监听器类型
  status: number // 监听器状态
  event: string // 监听事件
  valueType: string // 监听器值类型
  value: string // 监听器值
}

/** 流程监听器 Response VO */
export interface BpmProcessListenerRespVO {
  id: number // 编号
  name: string // 监听器名字
  type: string // 监听器类型
  status: number // 监听器状态
  event: string // 监听事件
  valueType: string // 监听器值类型
  value: string // 监听器值
  createTime: Date // 创建时间
}

/** 查询流程监听器分页 */
export function getProcessListenerPage(params: BpmProcessListenerPageReqVO) {
  return http.get<PageResult<BpmProcessListenerRespVO>>(`${baseUrl}/page`, params)
}

/** 查询流程监听器 */
export function getProcessListener(id: number) {
  return http.get<BpmProcessListenerRespVO | null>(`${baseUrl}/get?id=${id}`)
}

/** 新增流程监听器 */
export function createProcessListener(data: BpmProcessListenerSaveReqVO) {
  return http.post<number>(`${baseUrl}/create`, data)
}

/** 更新流程监听器 */
export function updateProcessListener(data: BpmProcessListenerSaveReqVO) {
  return http.put<boolean>(`${baseUrl}/update`, data)
}

/** 删除流程监听器 */
export function deleteProcessListener(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete?id=${id}`)
}

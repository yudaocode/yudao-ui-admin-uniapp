import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 请假申请分页 Request VO */
export interface BpmOALeavePageReqVO extends PageParam {
  status?: number // 审批结果
  type?: number // 请假类型
  reason?: string // 原因
  createTime?: string[] // 申请时间
}

/** 请假申请创建 Request VO */
export interface BpmOALeaveCreateReqVO {
  startTime: number // 请假的开始时间
  endTime: number // 请假的结束时间
  type: number // 请假类型
  reason: string // 原因
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 请假申请更新 Request VO，只提交业务编号和修改后的业务字段 */
export interface BpmOALeaveUpdateReqVO {
  id: number // 请假表单主键
  type?: number // 请假类型
  reason?: string // 原因
  startTime?: number // 请假的开始时间
  endTime?: number // 请假的结束时间
}

/** 请假申请 Response VO */
export interface BpmOALeaveRespVO {
  id: number // 请假表单主键
  type: number // 请假类型
  reason: string // 原因
  createTime: Date // 申请时间
  startTime: number // 请假的开始时间
  endTime: number // 请假的结束时间
  processInstanceId: string // 流程编号
  status: number // 审批结果
}

/** 创建请假申请 */
export function createLeave(data: BpmOALeaveCreateReqVO) {
  return http.post<number>('/bpm/oa/leave/create', data)
}

/** 更新请假申请 */
export function updateLeave(data: BpmOALeaveUpdateReqVO) {
  return http.put('/bpm/oa/leave/update', data)
}

/** 获得请假申请 */
export function getLeave(id: number) {
  return http.get<BpmOALeaveRespVO>(`/bpm/oa/leave/get?id=${id}`)
}

/** 获得请假申请分页 */
export function getLeavePage(params: BpmOALeavePageReqVO) {
  return http.get<PageResult<BpmOALeaveRespVO>>('/bpm/oa/leave/page', params)
}

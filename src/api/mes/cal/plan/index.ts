import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 排班计划分页 Request VO */
export interface MesCalPlanPageReqVO extends PageParam {
  code?: string // 计划编码
  name?: string // 计划名称
  shiftType?: number // 轮班方式
  status?: number // 状态
  calendarType?: number // 班组类型
  startDate?: string[] // 开始日期
  endDate?: string[] // 结束日期
}

/** MES 排班计划新增/修改 Request VO */
export interface MesCalPlanSaveReqVO {
  id?: number // 计划编号
  code: string // 计划编码
  name: string // 计划名称
  calendarType: number // 班组类型
  startDate: string | number | Date // 开始日期
  endDate: string | number | Date // 结束日期
  shiftType: number // 轮班方式
  shiftMethod?: number // 倒班方式
  shiftCount?: number // 倒班天数
  status?: number // 状态
  remark?: string // 备注
}

/** MES 排班计划 Response VO */
export interface MesCalPlanRespVO {
  id: number // 计划编号
  code: string // 计划编码
  name: string // 计划名称
  calendarType?: number // 班组类型
  startDate: string | number | Date // 开始日期
  endDate: string | number | Date // 结束日期
  shiftType?: number // 轮班方式
  shiftMethod?: number // 倒班方式
  shiftCount?: number // 倒班天数
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询排班计划分页 */
export function getPlanPage(params: MesCalPlanPageReqVO) {
  return http.get<PageResult<MesCalPlanRespVO>>(`/mes/cal/plan/page`, params)
}

/** 查询排班计划详情 */
export function getPlan(id: number) {
  return http.get<MesCalPlanRespVO>(`/mes/cal/plan/get?id=${id}`)
}

/** 新增排班计划 */
export function createPlan(data: MesCalPlanSaveReqVO) {
  return http.post<number>(`/mes/cal/plan/create`, data)
}

/** 修改排班计划 */
export function updatePlan(data: MesCalPlanSaveReqVO) {
  return http.put<boolean>(`/mes/cal/plan/update`, data)
}

/** 确认排班计划 */
export function confirmPlan(id: number) {
  return http.put<boolean>(`/mes/cal/plan/confirm?id=${id}`)
}

/** 删除排班计划 */
export function deletePlan(id: number) {
  return http.delete<boolean>(`/mes/cal/plan/delete?id=${id}`)
}

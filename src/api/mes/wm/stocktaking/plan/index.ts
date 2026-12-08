import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 盘点方案分页 Request VO */
export interface MesWmStockTakingPlanPageReqVO extends PageParam {
  code?: string // 方案编码
  name?: string // 方案名称
  type?: number // 盘点类型
  status?: number // 状态
}

/** MES 盘点方案参数分页 Request VO */
export interface MesWmStockTakingPlanParamPageReqVO extends PageParam {
  planId?: number // 方案 ID
}

/** MES 盘点方案参数新增/修改 Request VO */
export interface MesWmStockTakingPlanParamSaveReqVO {
  id?: number // 编号
  planId: number // 方案 ID
  type: number // 参数类型
  valueId: number // 参数值 ID
  valueCode?: string // 参数值编码
  valueName?: string // 参数值名称
  remark?: string // 备注
}

/** MES 盘点方案新增/修改 Request VO */
export interface MesWmStockTakingPlanSaveReqVO {
  id?: number // 编号
  code: string // 方案编码
  name: string // 方案名称
  type: number // 盘点类型
  startTime?: string | number | Date // 计划开始时间
  endTime?: string | number | Date // 计划结束时间
  blindFlag: boolean // 是否盲盘
  frozen: boolean // 是否冻结库存
  remark?: string // 备注
}

/** MES 盘点方案参数 Response VO */
export interface MesWmStockTakingPlanParamRespVO {
  id: number // 编号
  planId: number // 方案 ID
  type: number // 参数类型
  valueId: number // 参数值 ID
  valueCode?: string // 参数值编码
  valueName?: string // 参数值名称
  remark?: string // 备注
}

/** MES 盘点方案 Response VO */
export interface MesWmStockTakingPlanRespVO {
  id: number // 编号
  code: string // 方案编码
  name: string // 方案名称
  type: number // 盘点类型
  startTime?: string | number | Date // 计划开始时间
  endTime?: string | number | Date // 计划结束时间
  blindFlag: boolean // 是否盲盘
  frozen: boolean // 是否冻结库存
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 更新盘点方案状态 */
export function updateStockTakingPlanStatus(id: number, status: number) {
  return http.put<boolean>(`/mes/wm/stocktaking-plan/update-status?id=${id}&status=${status}`)
}

/** 获取盘点方案分页 */
export function getStockTakingPlanPage(params: MesWmStockTakingPlanPageReqVO) {
  return http.get<PageResult<MesWmStockTakingPlanRespVO>>('/mes/wm/stocktaking-plan/page', params)
}

/** 获取盘点方案详情 */
export function getStockTakingPlan(id: number) {
  return http.get<MesWmStockTakingPlanRespVO>(`/mes/wm/stocktaking-plan/get?id=${id}`)
}

/** 创建盘点方案 */
export function createStockTakingPlan(data: MesWmStockTakingPlanSaveReqVO) {
  return http.post<number>('/mes/wm/stocktaking-plan/create', data)
}

/** 修改盘点方案 */
export function updateStockTakingPlan(data: MesWmStockTakingPlanSaveReqVO) {
  return http.put<boolean>('/mes/wm/stocktaking-plan/update', data)
}

/** 删除盘点方案 */
export function deleteStockTakingPlan(id: number) {
  return http.delete<boolean>(`/mes/wm/stocktaking-plan/delete?id=${id}`)
}

/** 获取盘点方案参数分页 */
export function getStockTakingPlanParamPage(params: MesWmStockTakingPlanParamPageReqVO) {
  return http.get<PageResult<MesWmStockTakingPlanParamRespVO>>('/mes/wm/stocktaking-plan-param/page', params)
}

/** 获取盘点方案参数详情 */
export function getStockTakingPlanParam(id: number) {
  return http.get<MesWmStockTakingPlanParamRespVO>(`/mes/wm/stocktaking-plan-param/get?id=${id}`)
}

/** 创建盘点方案参数 */
export function createStockTakingPlanParam(data: MesWmStockTakingPlanParamSaveReqVO) {
  return http.post<number>('/mes/wm/stocktaking-plan-param/create', data)
}

/** 修改盘点方案参数 */
export function updateStockTakingPlanParam(data: MesWmStockTakingPlanParamSaveReqVO) {
  return http.put<boolean>('/mes/wm/stocktaking-plan-param/update', data)
}

/** 删除盘点方案参数 */
export function deleteStockTakingPlanParam(id: number) {
  return http.delete<boolean>(`/mes/wm/stocktaking-plan-param/delete?id=${id}`)
}

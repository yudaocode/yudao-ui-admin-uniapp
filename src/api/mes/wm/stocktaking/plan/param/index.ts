import type { PageResult } from '@/http/types'
import type { MesWmStockTakingPlanParamPageReqVO, MesWmStockTakingPlanParamRespVO, MesWmStockTakingPlanParamSaveReqVO } from '@/api/mes/wm/stocktaking/plan'
import { http } from '@/http/http'

/** 查询盘点计划参数详情 */
export function getStockTakingPlanParam(id: number) {
  return http.get<MesWmStockTakingPlanParamRespVO>(`/mes/wm/stocktaking-plan-param/get?id=${id}`)
}

/** 查询盘点计划参数分页 */
export function getStockTakingPlanParamPage(params: MesWmStockTakingPlanParamPageReqVO) {
  return http.get<PageResult<MesWmStockTakingPlanParamRespVO>>('/mes/wm/stocktaking-plan-param/page', params)
}

/** 新增盘点计划参数 */
export function createStockTakingPlanParam(data: MesWmStockTakingPlanParamSaveReqVO) {
  return http.post<number>('/mes/wm/stocktaking-plan-param/create', data)
}

/** 修改盘点计划参数 */
export function updateStockTakingPlanParam(data: MesWmStockTakingPlanParamSaveReqVO) {
  return http.put<boolean>('/mes/wm/stocktaking-plan-param/update', data)
}

/** 删除盘点计划参数 */
export function deleteStockTakingPlanParam(id: number) {
  return http.delete<boolean>(`/mes/wm/stocktaking-plan-param/delete?id=${id}`)
}

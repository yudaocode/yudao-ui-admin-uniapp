import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 工艺路线分页 Request VO */
export interface MesProRoutePageReqVO extends PageParam {
  code?: string // 工艺路线编码
  name?: string // 工艺路线名称
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** MES 工艺路线新增/修改 Request VO */
export interface MesProRouteSaveReqVO {
  id?: number // 编号
  code: string // 工艺路线编码
  name: string // 工艺路线名称
  description?: string // 工艺路线说明
  remark?: string // 备注
}

/** MES 工艺路线 Response VO */
export interface MesProRouteRespVO {
  id: number // 编号
  code: string // 工艺路线编码
  name: string // 工艺路线名称
  description?: string // 工艺路线说明
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询工艺路线分页 */
export function getRoutePage(params: MesProRoutePageReqVO) {
  return http.get<PageResult<MesProRouteRespVO>>('/mes/pro/route/page', params)
}

/** 查询工艺路线精简列表 */
export function getSimpleRouteList() {
  return http.get<MesProRouteRespVO[]>('/mes/pro/route/simple-list')
}

/** 查询工艺路线 */
export function getRoute(id: number) {
  return http.get<MesProRouteRespVO | null>(`/mes/pro/route/get?id=${id}`)
}

/** 新增工艺路线 */
export function createRoute(data: MesProRouteSaveReqVO) {
  return http.post<number>('/mes/pro/route/create', data)
}

/** 更新工艺路线 */
export function updateRoute(data: MesProRouteSaveReqVO) {
  return http.put<boolean>('/mes/pro/route/update', data)
}

/** 更新工艺路线状态 */
export function updateRouteStatus(id: number, status: number) {
  return http.put<boolean>(`/mes/pro/route/update-status?id=${id}&status=${status}`)
}

/** 删除工艺路线 */
export function deleteRoute(id: number) {
  return http.delete<boolean>(`/mes/pro/route/delete?id=${id}`)
}

import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 商机状态组 Response VO */
export interface CrmBusinessStatusRespVO {
  id: number // 状态组编号
  name: string // 状态组名字
  deptIds: number[] // 使用的部门编号
  deptNames: string[] // 使用的部门名称
  creator: string // 创建人
  createTime: number // 创建时间
  statuses: CrmBusinessStatusStatusRespVO[] // 状态集合
}

/** 商机状态 Response VO */
export interface CrmBusinessStatusStatusRespVO {
  id: number // 状态编号
  name: string // 状态名
  percent: number // 赢单率
  sort: number // 排序
}

/** 商机状态组新增/修改 Request VO */
export interface CrmBusinessStatusSaveReqVO {
  id?: number // 主键
  name: string // 状态类型名
  deptIds?: number[] // 使用的部门编号
  statuses: CrmBusinessStatusStatusSaveReqVO[] // 商机状态集合
}

/** 商机状态新增/修改 Request VO */
export interface CrmBusinessStatusStatusSaveReqVO {
  id?: number // 状态编号
  name: string // 状态名
  percent: number // 赢单率
  sort?: number // 排序
}

/** 商机结束阶段选项（前端展示用） */
export interface BusinessStatusOption {
  id?: number
  name: string
  percent?: number
  endStatus?: number
  key?: string
}

/** 默认结束阶段 */
export const DEFAULT_STATUSES: BusinessStatusOption[] = [
  { endStatus: 1, key: '结束', name: '赢单', percent: 100 },
  { endStatus: 2, key: '结束', name: '输单', percent: 0 },
  { endStatus: 3, key: '结束', name: '无效', percent: 0 },
]

/** 查询商机状态组分页列表 */
export function getBusinessStatusPage(params: PageParam) {
  return http.get<PageResult<CrmBusinessStatusRespVO>>('/crm/business-status/page', params)
}

/** 新增商机状态组 */
export function createBusinessStatus(data: CrmBusinessStatusSaveReqVO) {
  return http.post<number>('/crm/business-status/create', data)
}

/** 修改商机状态组 */
export function updateBusinessStatus(data: CrmBusinessStatusSaveReqVO) {
  return http.put<boolean>('/crm/business-status/update', data)
}

/** 查询商机状态组详情 */
export function getBusinessStatus(id: number) {
  return http.get<CrmBusinessStatusRespVO>(`/crm/business-status/get?id=${id}`)
}

/** 删除商机状态组 */
export function deleteBusinessStatus(id: number) {
  return http.delete<boolean>(`/crm/business-status/delete?id=${id}`)
}

/** 获得商机状态组精简列表 */
export function getBusinessStatusTypeSimpleList() {
  return http.get<CrmBusinessStatusRespVO[]>('/crm/business-status/type-simple-list')
}

/** 获得商机阶段精简列表 */
export function getBusinessStatusSimpleList(typeId: number) {
  return http.get<CrmBusinessStatusStatusRespVO[]>('/crm/business-status/status-simple-list', { typeId })
}

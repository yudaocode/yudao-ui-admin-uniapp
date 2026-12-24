import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** FMS 辅助核算项目分页 Request VO */
export interface FmsAuxiliaryItemPageReqVO extends PageParam {
  accountSetId: number // 账套编号
  auxiliaryTypeId: number // 辅助核算类别编号
  search?: string // 关键词，匹配编码或名称
}

/** FMS 辅助核算项目新增/修改 Request VO */
export interface FmsAuxiliaryItemSaveReqVO {
  id?: number // 编号
  accountSetId: number // 账套编号
  auxiliaryTypeId: number // 辅助核算类别编号
  code: string // 编码
  name: string // 名称
  remark?: string // 备注
  specification?: string // 规格
  unit?: string // 单位
}

/** FMS 辅助核算项目 Response VO */
export interface FmsAuxiliaryItemRespVO {
  id: number // 编号
  accountSetId: number // 账套编号
  auxiliaryTypeId: number // 辅助核算类别编号
  code: string // 编码
  name: string // 名称
  remark?: string // 备注
  specification?: string // 规格
  unit?: string // 单位
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询辅助核算项目分页 */
export function getAuxiliaryItemPage(params: FmsAuxiliaryItemPageReqVO) {
  return http.get<PageResult<FmsAuxiliaryItemRespVO>>('/fms/config/auxiliary-item/page', params)
}

/** 查询辅助核算项目 */
export function getAuxiliaryItem(accountSetId: number, id: number) {
  return http.get<FmsAuxiliaryItemRespVO>('/fms/config/auxiliary-item/get', { accountSetId, id })
}

/** 查询辅助核算项目精简列表 */
export function getSimpleAuxiliaryItemList(accountSetId: number, auxiliaryTypeId: number, status?: number) {
  return http.get<FmsAuxiliaryItemRespVO[]>('/fms/config/auxiliary-item/simple-list', { accountSetId, auxiliaryTypeId, status })
}

/** 新增辅助核算项目 */
export function createAuxiliaryItem(data: FmsAuxiliaryItemSaveReqVO) {
  return http.post<number>('/fms/config/auxiliary-item/create', data)
}

/** 更新辅助核算项目 */
export function updateAuxiliaryItem(data: FmsAuxiliaryItemSaveReqVO) {
  return http.put<boolean>('/fms/config/auxiliary-item/update', data)
}

/** 批量删除辅助核算项目 */
export function deleteAuxiliaryItemList(accountSetId: number, ids: number[]) {
  return http.delete<boolean>('/fms/config/auxiliary-item/delete-list', undefined, { accountSetId, ids: ids.join(',') })
}

/** 更新辅助核算项目状态 */
export function updateAuxiliaryItemStatus(accountSetId: number, id: number, status: number) {
  return http.put<boolean>('/fms/config/auxiliary-item/update-status', { accountSetId, id, status })
}

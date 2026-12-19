import { http } from '@/http/http'

/** FMS 辅助核算类别新增/修改 Request VO */
export interface FmsAuxiliaryTypeSaveReqVO {
  id?: number // 编号
  accountSetId: number // 账套编号
  name: string // 名称
}

/** FMS 辅助核算类别 Response VO */
export interface FmsAuxiliaryTypeRespVO {
  id: number // 编号
  name: string // 名称
  systemPreset: boolean // 是否系统预置
  accountSetId: number // 账套编号
  type: number // 类型，参见 FmsAuxiliaryTypeEnum 枚举
}

/** 查询辅助核算类别列表 */
export function getAuxiliaryTypeList(accountSetId: number) {
  return http.get<FmsAuxiliaryTypeRespVO[]>('/fms/config/auxiliary-type/list', { accountSetId })
}

/** 查询辅助核算类别精简列表 */
export function getSimpleAuxiliaryTypeList(accountSetId: number) {
  return http.get<FmsAuxiliaryTypeRespVO[]>('/fms/config/auxiliary-type/simple-list', { accountSetId })
}

/** 新增辅助核算类别 */
export function createAuxiliaryType(data: FmsAuxiliaryTypeSaveReqVO) {
  return http.post<number>('/fms/config/auxiliary-type/create', data)
}

/** 更新辅助核算类别 */
export function updateAuxiliaryType(data: FmsAuxiliaryTypeSaveReqVO) {
  return http.put<boolean>('/fms/config/auxiliary-type/update', data)
}

/** 删除辅助核算类别 */
export function deleteAuxiliaryType(accountSetId: number, id: number) {
  return http.delete<boolean>('/fms/config/auxiliary-type/delete', undefined, { accountSetId, id })
}

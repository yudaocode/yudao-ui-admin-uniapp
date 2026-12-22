import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 缺陷类型分页 Request VO */
export interface MesQcDefectPageReqVO extends PageParam {
  code?: string // 缺陷编码
  name?: string // 缺陷描述
  type?: number // 检测项类型
  level?: number // 缺陷等级
}

/** MES 缺陷类型新增/修改 Request VO */
export interface MesQcDefectSaveReqVO {
  id?: number // 编号
  code: string // 缺陷编码
  name: string // 缺陷描述
  type: number // 检测项类型
  level: number // 缺陷等级，参见 MesQcDefectLevelEnum 枚举
  remark?: string // 备注
}

/** MES 缺陷类型 Response VO */
export interface MesQcDefectRespVO {
  id: number // 编号
  code: string // 缺陷编码
  name: string // 缺陷描述
  type: number // 检测项类型
  level: number // 缺陷等级
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询缺陷类型分页 */
export function getDefectPage(params: MesQcDefectPageReqVO) {
  return http.get<PageResult<MesQcDefectRespVO>>(`/mes/qc/defect/page`, params)
}

/** 查询缺陷类型精简列表 */
export function getSimpleDefectList() {
  return http.get<MesQcDefectRespVO[]>(`/mes/qc/defect/simple-list`)
}

/** 查询缺陷类型 */
export function getDefect(id: number) {
  return http.get<MesQcDefectRespVO | null>(`/mes/qc/defect/get?id=${id}`)
}

/** 新增缺陷类型 */
export function createDefect(data: MesQcDefectSaveReqVO) {
  return http.post<number>(`/mes/qc/defect/create`, data)
}

/** 更新缺陷类型 */
export function updateDefect(data: MesQcDefectSaveReqVO) {
  return http.put<boolean>(`/mes/qc/defect/update`, data)
}

/** 删除缺陷类型 */
export function deleteDefect(id: number) {
  return http.delete<boolean>(`/mes/qc/defect/delete?id=${id}`)
}

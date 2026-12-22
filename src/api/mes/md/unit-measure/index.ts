import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 计量单位分页 Request VO */
export interface MesMdUnitMeasurePageReqVO extends PageParam {
  code?: string // 单位编码
  name?: string // 单位名称
  status?: number // 状态
}

/** MES 计量单位新增/修改 Request VO */
export interface MesMdUnitMeasureSaveReqVO {
  id?: number // 单位编号
  code: string // 单位编码
  name: string // 单位名称
  primaryFlag: boolean // 是否主单位
  primaryId?: number // 主单位编号
  changeRate?: number // 与主单位换算比例
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** MES 计量单位 Response VO */
export interface MesMdUnitMeasureRespVO {
  id: number // 单位编号
  code: string // 单位编码
  name: string // 单位名称
  primaryFlag: boolean // 是否主单位
  primaryId?: number // 主单位编号
  changeRate?: number // 与主单位换算比例
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询计量单位分页 */
export function getUnitMeasurePage(params: MesMdUnitMeasurePageReqVO) {
  return http.get<PageResult<MesMdUnitMeasureRespVO>>(`/mes/md/unit-measure/page`, params)
}

/** 查询计量单位精简列表 */
export function getSimpleUnitMeasureList() {
  return http.get<MesMdUnitMeasureRespVO[]>(`/mes/md/unit-measure/simple-list`)
}

/** 查询计量单位 */
export function getUnitMeasure(id: number) {
  return http.get<MesMdUnitMeasureRespVO | null>(`/mes/md/unit-measure/get?id=${id}`)
}

/** 新增计量单位 */
export function createUnitMeasure(data: MesMdUnitMeasureSaveReqVO) {
  return http.post<number>(`/mes/md/unit-measure/create`, data)
}

/** 更新计量单位 */
export function updateUnitMeasure(data: MesMdUnitMeasureSaveReqVO) {
  return http.put<boolean>(`/mes/md/unit-measure/update`, data)
}

/** 删除计量单位 */
export function deleteUnitMeasure(id: number) {
  return http.delete<boolean>(`/mes/md/unit-measure/delete?id=${id}`)
}

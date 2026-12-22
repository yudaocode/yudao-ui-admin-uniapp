import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 质检指标分页 Request VO */
export interface MesQcIndicatorPageReqVO extends PageParam {
  code?: string // 检测项编码
  name?: string // 检测项名称
  type?: number // 检测项类型
  resultType?: number // 结果值类型
}

/** MES 质检指标新增/修改 Request VO */
export interface MesQcIndicatorSaveReqVO {
  id?: number // 编号
  code: string // 检测项编码
  name: string // 检测项名称
  type: number // 检测项类型
  tool?: string // 检测工具
  resultType: number // 结果值类型
  resultSpecification?: string // 结果值属性
  remark?: string // 备注
}

/** MES 质检指标 Response VO */
export interface MesQcIndicatorRespVO {
  id: number // 编号
  code: string // 检测项编码
  name: string // 检测项名称
  type: number // 检测项类型
  tool?: string // 检测工具
  resultType: number // 结果值类型
  resultSpecification?: string // 结果值属性
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询质检指标分页 */
export function getIndicatorPage(params: MesQcIndicatorPageReqVO) {
  return http.get<PageResult<MesQcIndicatorRespVO>>(`/mes/qc/indicator/page`, params)
}

/** 查询质检指标 */
export function getIndicator(id: number) {
  return http.get<MesQcIndicatorRespVO | null>(`/mes/qc/indicator/get?id=${id}`)
}

/** 新增质检指标 */
export function createIndicator(data: MesQcIndicatorSaveReqVO) {
  return http.post<number>(`/mes/qc/indicator/create`, data)
}

/** 更新质检指标 */
export function updateIndicator(data: MesQcIndicatorSaveReqVO) {
  return http.put<boolean>(`/mes/qc/indicator/update`, data)
}

/** 删除质检指标 */
export function deleteIndicator(id: number) {
  return http.delete<boolean>(`/mes/qc/indicator/delete?id=${id}`)
}

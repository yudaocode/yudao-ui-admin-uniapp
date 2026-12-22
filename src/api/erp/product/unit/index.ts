import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** ERP 产品单位分页 Request VO */
export interface ErpProductUnitPageReqVO extends PageParam {
  name?: string // 单位名字
  status?: number // 单位状态，参见 CommonStatusEnum 枚举
}

/** ERP 产品单位新增/修改 Request VO */
export interface ErpProductUnitSaveReqVO {
  id?: number // 单位编号
  name: string // 单位名字
  status: number // 单位状态，参见 CommonStatusEnum 枚举
}

/** ERP 产品单位 Response VO */
export interface ErpProductUnitRespVO {
  id: number // 单位编号
  name: string // 单位名字
  status: number // 单位状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询产品单位分页 */
export function getProductUnitPage(params: ErpProductUnitPageReqVO) {
  return http.get<PageResult<ErpProductUnitRespVO>>('/erp/product-unit/page', params)
}

/** 查询产品单位精简列表 */
export function getSimpleProductUnitList() {
  return http.get<ErpProductUnitRespVO[]>('/erp/product-unit/simple-list')
}

/** 查询产品单位 */
export function getProductUnit(id: number) {
  return http.get<ErpProductUnitRespVO | null>(`/erp/product-unit/get?id=${id}`)
}

/** 新增产品单位 */
export function createProductUnit(data: ErpProductUnitSaveReqVO) {
  return http.post<number>('/erp/product-unit/create', data)
}

/** 更新产品单位 */
export function updateProductUnit(data: ErpProductUnitSaveReqVO) {
  return http.put<boolean>('/erp/product-unit/update', data)
}

/** 删除产品单位 */
export function deleteProductUnit(id: number) {
  return http.delete<boolean>(`/erp/product-unit/delete?id=${id}`)
}

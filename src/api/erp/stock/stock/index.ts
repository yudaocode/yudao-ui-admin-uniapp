import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** ERP 库存分页 Request VO */
export interface ErpStockPageReqVO extends PageParam {
  productId?: number // 产品编号
  warehouseId?: number // 仓库编号
}

/** ERP 库存 Response VO */
export interface ErpStockRespVO {
  id: number // 编号
  productId: number // 产品编号
  warehouseId: number // 仓库编号
  count: number // 库存数量
  productName: string // 产品名称
  categoryName: string // 产品分类
  unitName: string // 单位
  warehouseName: string // 仓库名称
}

/** 查询产品库存分页 */
export function getStockPage(params: ErpStockPageReqVO) {
  return http.get<PageResult<ErpStockRespVO>>('/erp/stock/page', params)
}

/** 查询产品库存 */
export function getStock(id: number) {
  return http.get<ErpStockRespVO | null>(`/erp/stock/get?id=${id}`)
}

/** 按产品和仓库查询产品库存 */
export function getStockByProductAndWarehouse(productId: number, warehouseId: number) {
  return http.get<ErpStockRespVO | null>('/erp/stock/get', { productId, warehouseId })
}

/** 查询产品库存数量 */
export function getStockCount(productId: number) {
  return http.get<number>('/erp/stock/get-count', { productId })
}

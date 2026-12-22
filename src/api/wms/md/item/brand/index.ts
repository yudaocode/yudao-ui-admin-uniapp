import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** WMS 商品品牌分页 Request VO */
export interface WmsItemBrandPageReqVO extends PageParam {
  code?: string // 品牌编号
  name?: string // 品牌名称
}

/** WMS 商品品牌新增/修改 Request VO */
export interface WmsItemBrandSaveReqVO {
  id?: number // 编号
  code: string // 品牌编号
  name: string // 品牌名称
}

/** WMS 商品品牌 Response VO */
export interface WmsItemBrandRespVO {
  id: number // 编号
  code: string // 品牌编号
  name: string // 品牌名称
  createTime: Date // 创建时间
}

/** 查询商品品牌分页 */
export function getItemBrandPage(params: WmsItemBrandPageReqVO) {
  return http.get<PageResult<WmsItemBrandRespVO>>('/wms/item-brand/page', params)
}

/** 查询商品品牌精简列表 */
export function getSimpleItemBrandList() {
  return http.get<WmsItemBrandRespVO[]>('/wms/item-brand/simple-list')
}

/** 查询商品品牌 */
export function getItemBrand(id: number) {
  return http.get<WmsItemBrandRespVO | null>(`/wms/item-brand/get?id=${id}`)
}

/** 新增商品品牌 */
export function createItemBrand(data: WmsItemBrandSaveReqVO) {
  return http.post<number>('/wms/item-brand/create', data)
}

/** 更新商品品牌 */
export function updateItemBrand(data: WmsItemBrandSaveReqVO) {
  return http.put<boolean>('/wms/item-brand/update', data)
}

/** 删除商品品牌 */
export function deleteItemBrand(id: number) {
  return http.delete<boolean>(`/wms/item-brand/delete?id=${id}`)
}

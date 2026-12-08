import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** IoT 产品分类分页 Request VO */
export interface IotProductCategoryPageReqVO extends PageParam {
  name?: string // 分类名字
  createTime?: string[] // 创建时间
}

/** IoT 产品分类新增/修改 Request VO */
export interface IotProductCategorySaveReqVO {
  id?: number // 分类 ID
  name: string // 分类名字
  sort: number // 分类排序
  status: number // 分类状态
  description?: string // 分类描述
}

/** IoT 产品分类 Response VO */
export interface IotProductCategoryRespVO {
  id?: number // 分类 ID
  name: string // 分类名字
  sort: number // 分类排序
  status: number // 分类状态
  description?: string // 分类描述
  createTime?: Date // 创建时间
}

/** 获取产品分类分页 */
export function getProductCategoryPage(params: IotProductCategoryPageReqVO) {
  return http.get<PageResult<IotProductCategoryRespVO>>('/iot/product-category/page', params)
}

/** 获取产品分类详情 */
export function getProductCategory(id: number) {
  return http.get<IotProductCategoryRespVO>(`/iot/product-category/get?id=${id}`)
}

/** 创建产品分类 */
export function createProductCategory(data: IotProductCategorySaveReqVO) {
  return http.post<number>('/iot/product-category/create', data)
}

/** 更新产品分类 */
export function updateProductCategory(data: IotProductCategorySaveReqVO) {
  return http.put<boolean>('/iot/product-category/update', data)
}

/** 删除产品分类 */
export function deleteProductCategory(id: number) {
  return http.delete<boolean>(`/iot/product-category/delete?id=${id}`)
}

/** 获取产品分类精简列表 */
export function getSimpleProductCategoryList() {
  return http.get<Pick<IotProductCategoryRespVO, 'id' | 'name'>[]>('/iot/product-category/simple-list')
}

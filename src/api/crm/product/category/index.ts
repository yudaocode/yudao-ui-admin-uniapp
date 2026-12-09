import { http } from '@/http/http'

/** 产品分类新增/修改 Request VO */
export interface CrmProductCategoryCreateReqVO {
  id?: number // 分类编号
  name: string // 分类名称
  parentId: number // 父级编号
}

/** 产品分类列表 Request VO */
export interface CrmProductCategoryListReqVO {
  name?: string // 名称
  parentId?: number // 父级 id
  createTime?: string // 创建时间
}

/** 产品分类 Response VO */
export interface CrmProductCategoryRespVO {
  id: number // 分类编号
  name: string // 分类名称
  parentId: number // 父级编号
  createTime: Date | string // 创建时间
  children?: CrmProductCategoryRespVO[] // 子分类，前端构树使用
}

/** 查询产品分类 */
export function getProductCategory(id: number) {
  return http.get<CrmProductCategoryRespVO>(`/crm/product-category/get?id=${id}`)
}

/** 新增产品分类 */
export function createProductCategory(data: CrmProductCategoryCreateReqVO) {
  return http.post<number>('/crm/product-category/create', data)
}

/** 更新产品分类 */
export function updateProductCategory(data: CrmProductCategoryCreateReqVO) {
  return http.put<boolean>('/crm/product-category/update', data)
}

/** 删除产品分类 */
export function deleteProductCategory(id: number) {
  return http.delete<boolean>(`/crm/product-category/delete?id=${id}`)
}

/** 查询产品分类列表 */
export function getProductCategoryList(params?: CrmProductCategoryListReqVO) {
  return http.get<CrmProductCategoryRespVO[]>('/crm/product-category/list', params)
}

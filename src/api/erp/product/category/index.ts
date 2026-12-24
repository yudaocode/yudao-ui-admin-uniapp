import { http } from '@/http/http'

/** ERP 产品分类列表 Request VO */
export interface ErpProductCategoryListReqVO {
  name?: string // 分类名称
  status?: number // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 产品分类新增/修改 Request VO */
export interface ErpProductCategorySaveReqVO {
  id?: number // 分类编号
  parentId: number // 父分类编号
  name: string // 分类名称
  code: string // 分类编码
  sort: number // 分类排序
  status: number // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 产品分类 Response VO */
export interface ErpProductCategoryRespVO {
  id: number // 分类编号
  parentId: number // 父分类编号
  name: string // 分类名称
  code: string // 分类编码
  sort?: number // 分类排序
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询产品分类列表 */
export function getProductCategoryList(params?: ErpProductCategoryListReqVO) {
  return http.get<ErpProductCategoryRespVO[]>('/erp/product-category/list', params)
}

/** 查询产品分类精简列表 */
export function getSimpleProductCategoryList(status?: number) {
  return http.get<ErpProductCategoryRespVO[]>('/erp/product-category/simple-list', { status })
}

/** 查询产品分类 */
export function getProductCategory(id: number) {
  return http.get<ErpProductCategoryRespVO>(`/erp/product-category/get?id=${id}`)
}

/** 新增产品分类 */
export function createProductCategory(data: ErpProductCategorySaveReqVO) {
  return http.post<number>('/erp/product-category/create', data)
}

/** 更新产品分类 */
export function updateProductCategory(data: ErpProductCategorySaveReqVO) {
  return http.put<boolean>('/erp/product-category/update', data)
}

/** 删除产品分类 */
export function deleteProductCategory(id: number) {
  return http.delete<boolean>(`/erp/product-category/delete?id=${id}`)
}

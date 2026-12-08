import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const baseUrl = '/bpm/category'

/** 流程分类分页 Request VO */
export interface BpmCategoryPageReqVO extends PageParam {
  name?: string // 分类名
  code?: string // 分类标志
  status?: number // 分类状态
  createTime?: string[] // 创建时间
}

/** 流程分类创建/修改 Request VO */
export interface BpmCategorySaveReqVO {
  id?: number // 分类编号
  name: string // 分类名
  description?: string // 分类描述
  code: string // 分类标志
  status: number // 分类状态
  sort: number // 分类排序
}

/** 流程分类 Response VO */
export interface BpmCategoryRespVO {
  id: number // 分类编号
  name: string // 分类名
  code: string // 分类标志
  description?: string // 分类描述
  status: number // 分类状态
  sort: number // 分类排序
  createTime: Date // 创建时间
}

/** 获取流程分类分页列表 */
export function getCategoryPage(params: BpmCategoryPageReqVO) {
  return http.get<PageResult<BpmCategoryRespVO>>(`${baseUrl}/page`, params)
}

/** 获取流程分类详情 */
export function getCategory(id: number) {
  return http.get<BpmCategoryRespVO>(`${baseUrl}/get?id=${id}`)
}

/** 创建流程分类 */
export function createCategory(data: BpmCategorySaveReqVO) {
  return http.post<number>(`${baseUrl}/create`, data)
}

/** 更新流程分类 */
export function updateCategory(data: BpmCategorySaveReqVO) {
  return http.put<boolean>(`${baseUrl}/update`, data)
}

/** 删除流程分类 */
export function deleteCategory(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete?id=${id}`)
}

/** 获取流程分类精简列表 */
export function getSimpleCategoryList() {
  return http.get<BpmCategoryRespVO[]>(`${baseUrl}/simple-list`)
}

/** 批量修改流程分类的排序 */
export function updateCategorySortBatch(ids: number[]) {
  const params = ids.join(',')
  return http.put<boolean>(`${baseUrl}/update-sort-batch?ids=${params}`)
}

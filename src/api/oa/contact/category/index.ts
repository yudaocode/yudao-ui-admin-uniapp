import { http } from '@/http/http'

/** OA 联系人分类新增/修改 Request VO */
export interface OaContactCategorySaveReqVO {
  id?: number // 分类编号
  name: string // 分类名称
  sort: number // 显示排序
}

/** OA 联系人分类 Response VO */
export interface OaContactCategoryRespVO {
  id: number // 分类编号
  name: string // 分类名称
  sort?: number // 显示排序
  createTime?: Date // 创建时间
}

/** 查询联系人分类列表 */
export function getContactCategoryList() {
  return http.get<OaContactCategoryRespVO[]>('/oa/contact-category/list')
}

/** 查询分类精简列表 */
export function getSimpleContactCategoryList() {
  return http.get<OaContactCategoryRespVO[]>('/oa/contact-category/simple-list')
}

/** 创建联系人分类 */
export function createContactCategory(data: OaContactCategorySaveReqVO) {
  return http.post<number>('/oa/contact-category/create', data)
}

/** 更新联系人分类 */
export function updateContactCategory(data: OaContactCategorySaveReqVO) {
  return http.put<boolean>('/oa/contact-category/update', data)
}

/** 删除联系人分类 */
export function deleteContactCategory(id: number) {
  return http.delete<boolean>(`/oa/contact-category/delete?id=${id}`)
}

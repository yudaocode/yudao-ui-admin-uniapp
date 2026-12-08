import { http } from '@/http/http'

/** 示例分类列表 Request VO */
export interface Demo02CategoryListReqVO {
  name?: string // 名字
  parentId?: number // 父级编号
  createTime?: string[] // 创建时间
}

/** 示例分类新增/修改 Request VO */
export interface Demo02CategorySaveReqVO {
  id?: number // 编号
  name: string // 名字
  parentId: number // 父级编号
}

/** 示例分类 Response VO */
export interface Demo02CategoryRespVO {
  id: number // 编号
  name: string // 名字
  parentId: number // 父级编号
  createTime: number // 创建时间
  children?: Demo02CategoryRespVO[] // 子分类，前端构树使用
}

/** 获取示例分类列表（无分页，前端建树） */
export function getDemo02CategoryList(params?: Demo02CategoryListReqVO) {
  return http.get<Demo02CategoryRespVO[]>('/infra/demo02-category/list', params)
}

/** 获得示例分类 */
export function getDemo02Category(id: number) {
  return http.get<Demo02CategoryRespVO>(`/infra/demo02-category/get?id=${id}`)
}

/** 创建示例分类 */
export function createDemo02Category(data: Demo02CategorySaveReqVO) {
  return http.post<number>('/infra/demo02-category/create', data)
}

/** 更新示例分类 */
export function updateDemo02Category(data: Demo02CategorySaveReqVO) {
  return http.put<boolean>('/infra/demo02-category/update', data)
}

/** 删除示例分类 */
export function deleteDemo02Category(id: number) {
  return http.delete<boolean>(`/infra/demo02-category/delete?id=${id}`)
}

import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 示例联系人分页 Request VO */
export interface Demo01ContactPageReqVO extends PageParam {
  name?: string // 名字
  sex?: number // 性别
  createTime?: string[] // 创建时间
}

/** 示例联系人新增/修改 Request VO */
export interface Demo01ContactSaveReqVO {
  id?: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: number // 出生年
  description: string // 简介
  avatar?: string // 头像
}

/** 示例联系人 Response VO */
export interface Demo01ContactRespVO {
  id: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: number // 出生年
  description: string // 简介
  avatar?: string // 头像
  createTime: number // 创建时间
}

/** 获得示例联系人分页 */
export function getDemo01ContactPage(params: Demo01ContactPageReqVO) {
  return http.get<PageResult<Demo01ContactRespVO>>('/infra/demo01-contact/page', params)
}

/** 获得示例联系人 */
export function getDemo01Contact(id: number) {
  return http.get<Demo01ContactRespVO>(`/infra/demo01-contact/get?id=${id}`)
}

/** 创建示例联系人 */
export function createDemo01Contact(data: Demo01ContactSaveReqVO) {
  return http.post<number>('/infra/demo01-contact/create', data)
}

/** 更新示例联系人 */
export function updateDemo01Contact(data: Demo01ContactSaveReqVO) {
  return http.put<boolean>('/infra/demo01-contact/update', data)
}

/** 删除示例联系人 */
export function deleteDemo01Contact(id: number) {
  return http.delete<boolean>(`/infra/demo01-contact/delete?id=${id}`)
}

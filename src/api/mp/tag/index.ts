import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const baseUrl = '/mp/tag'

/** 管理后台 - 公众号标签分页 Request VO */
export interface MpTagPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
  name?: string // 标签名，模糊匹配
}

/** 管理后台 - 公众号标签创建 Request VO */
export interface MpTagCreateReqVO {
  name: string // 标签名
  accountId: number // 公众号账号的编号
}

/** 管理后台 - 公众号标签更新 Request VO */
export interface MpTagUpdateReqVO {
  name: string // 标签名
  id: number // 编号
}

/** 管理后台 - 公众号标签 Response VO */
export interface MpTagRespVO {
  name: string // 标签名
  id: number // 编号
  count: number // 此标签下粉丝数量
  createTime: Date // 创建时间
}

/** 管理后台 - 公众号标签精简信息 Response VO */
export interface MpTagSimpleRespVO {
  id: number // 编号
  tagId: number // 公众号的标签编号
  name: string // 标签名称
}

/** 创建公众号标签 */
export function createTag(data: MpTagCreateReqVO) {
  return http.post<number>(`${baseUrl}/create`, data)
}

/** 更新公众号标签 */
export function updateTag(data: MpTagUpdateReqVO) {
  return http.put<boolean>(`${baseUrl}/update`, data)
}

/** 删除公众号标签 */
export function deleteTag(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete?id=${id}`)
}

/** 获取公众号标签详情 */
export function getTag(id: number) {
  return http.get<MpTagRespVO>(`${baseUrl}/get?id=${id}`)
}

/** 获取公众号标签分页 */
export function getTagPage(params: MpTagPageReqVO) {
  return http.get<PageResult<MpTagRespVO>>(`${baseUrl}/page`, params)
}

/** 获取公众号标签精简列表 */
export function getSimpleTagList() {
  return http.get<MpTagSimpleRespVO[]>(`${baseUrl}/list-all-simple`)
}

/** 同步公众号标签 */
export function syncTag(accountId: number) {
  return http.post<boolean>(`${baseUrl}/sync?accountId=${accountId}`)
}

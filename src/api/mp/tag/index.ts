import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 公众号标签分页 Request VO */
export interface MpTagPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
  name?: string // 标签名，模糊匹配
}

/** 公众号标签创建 Request VO */
export interface MpTagCreateReqVO {
  name: string // 标签名
  accountId: number // 公众号账号的编号
}

/** 公众号标签更新 Request VO */
export interface MpTagUpdateReqVO {
  name: string // 标签名
  id: number // 编号
}

/** 公众号标签 Response VO */
export interface MpTagRespVO {
  name: string // 标签名
  id: number // 编号
  count: number // 此标签下粉丝数量
  createTime: Date // 创建时间
}

/** 公众号标签精简信息 Response VO */
export interface MpTagSimpleRespVO {
  id: number // 编号
  tagId: number // 公众号的标签编号
  name: string // 标签名称
}

/** 新增公众号标签 */
export function createTag(data: MpTagCreateReqVO) {
  return http.post<number>('/mp/tag/create', data)
}

/** 更新公众号标签 */
export function updateTag(data: MpTagUpdateReqVO) {
  return http.put<boolean>('/mp/tag/update', data)
}

/** 删除公众号标签 */
export function deleteTag(id: number) {
  return http.delete<boolean>(`/mp/tag/delete?id=${id}`)
}

/** 查询公众号标签 */
export function getTag(id: number) {
  return http.get<MpTagRespVO | null>(`/mp/tag/get?id=${id}`)
}

/** 查询公众号标签分页 */
export function getTagPage(params: MpTagPageReqVO) {
  return http.get<PageResult<MpTagRespVO>>('/mp/tag/page', params)
}

// TODO @AI：对齐下，前后端的 url 都改下；
/** 查询公众号标签精简列表 */
export function getSimpleTagList(accountId: number) {
  return http.get<MpTagSimpleRespVO[]>('/mp/tag/list-all-simple', { accountId })
}

/** 同步公众号标签 */
export function syncTag(accountId: number) {
  return http.post<boolean>(`/mp/tag/sync?accountId=${accountId}`)
}

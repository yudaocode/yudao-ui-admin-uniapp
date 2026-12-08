import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - 公众号草稿的分页 Request VO */
export interface MpDraftPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
}

/** 公众号草稿的图文条目，对应 WxJava WxMpDraftArticles。创建、更新请求和列表响应共用 */
export interface MpDraftArticle {
  title?: string // 标题
  author?: string // 作者
  digest?: string // 摘要
  content?: string // 内容
  contentSourceUrl?: string // 原文链接
  thumbMediaId?: string // 封面图的素材编号
  showCoverPic?: number // 是否显示封面
  needOpenComment?: number // 是否打开评论
  onlyFansCanComment?: number // 是否只有粉丝可以评论
  url?: string // 图文在微信侧的链接
  thumbUrl?: string // 封面图地址，列表时后端按 thumbMediaId 回填
}

/** 公众号草稿的图文列表，对应 WxJava WxMpDraftInfo */
export interface MpDraftContent {
  newsItem?: MpDraftArticle[] // 图文条目
}

/** 公众号草稿列表的一项，对应 WxJava WxMpDraftItem */
export interface MpDraftItem {
  mediaId?: string // 草稿的素材编号
  content?: MpDraftContent // 图文内容
  updateTime?: number // 更新时间，秒级时间戳
}

/** 创建公众号草稿的请求体，对应 WxJava WxMpAddDraft */
export interface MpDraftCreateReq {
  articles: MpDraftArticle[] // 图文条目
}

/** 创建空图文 */
export function createEmptyNewsItem(): MpDraftArticle {
  return {
    title: '',
    author: '',
    digest: '',
    content: '',
    contentSourceUrl: '',
    thumbMediaId: '',
    thumbUrl: '',
    showCoverPic: 1,
    needOpenComment: 0,
    onlyFansCanComment: 0,
  }
}

/** 获得公众号草稿分页 */
export function getDraftPage(params: MpDraftPageReqVO) {
  return http.get<PageResult<MpDraftItem>>('/mp/draft/page', params)
}

/** 创建公众号草稿 */
export function createDraft(accountId: number, articles: MpDraftArticle[]) {
  const data: MpDraftCreateReq = { articles }
  return http.post<string>(`/mp/draft/create?accountId=${accountId}`, data)
}

/** 更新公众号草稿 */
export function updateDraft(accountId: number, mediaId: string, articles: MpDraftArticle[]) {
  return http.put<boolean>(`/mp/draft/update?accountId=${accountId}&mediaId=${mediaId}`, articles)
}

/** 删除公众号草稿 */
export function deleteDraft(accountId: number, mediaId: string) {
  return http.delete<boolean>(`/mp/draft/delete?accountId=${accountId}&mediaId=${mediaId}`)
}

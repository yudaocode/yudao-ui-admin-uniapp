import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const baseUrl = '/mp/user'

/** 管理后台 - 公众号粉丝分页 Request VO */
export interface MpUserPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
  openid?: string // 公众号粉丝标识，模糊匹配
  unionId?: string // 微信生态唯一标识，模糊匹配
  nickname?: string // 公众号粉丝昵称，模糊匹配
}

/** 管理后台 - 公众号粉丝更新 Request VO */
export interface MpUserUpdateReqVO {
  id: number // 编号
  nickname?: string // 昵称
  remark?: string // 备注
  tagIds?: number[] // 标签编号数组
}

/** 管理后台 - 公众号粉丝 Response VO */
export interface MpUserRespVO {
  id: number // 编号
  openid: string // 公众号粉丝标识
  unionId: string // 微信生态唯一标识
  subscribeStatus: number // 关注状态 参见 CommonStatusEnum 枚举
  subscribeTime: Date // 关注时间
  unsubscribeTime?: Date // 取消关注时间
  nickname?: string // 昵称
  headImageUrl?: string // 头像地址
  language?: string // 语言
  country?: string // 国家
  province?: string // 省份
  city?: string // 城市
  remark?: string // 备注
  tagIds?: number[] // 标签编号数组
  accountId: number // 公众号账号的编号
  appId: string // 公众号账号的 appId
  createTime: Date // 创建时间
}

/** 更新公众号粉丝 */
export function updateUser(data: MpUserUpdateReqVO) {
  return http.put<boolean>(`${baseUrl}/update`, data)
}

/** 获取公众号粉丝详情 */
export function getUser(id: number) {
  return http.get<MpUserRespVO>(`${baseUrl}/get?id=${id}`)
}

/** 获取公众号粉丝分页 */
export function getUserPage(params: MpUserPageReqVO) {
  return http.get<PageResult<MpUserRespVO>>(`${baseUrl}/page`, params)
}

/** 同步公众号粉丝 */
export function syncUser(accountId: number) {
  return http.post<boolean>(`${baseUrl}/sync?accountId=${accountId}`)
}

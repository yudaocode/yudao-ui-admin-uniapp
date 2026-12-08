import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 社交用户分页 Request VO */
export interface SocialUserPageReqVO extends PageParam {
  type?: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  nickname?: string // 用户昵称
  openid?: string // 社交 openid
  createTime?: string[] // 创建时间
}

/** 社交用户 Response VO */
export interface SocialUserRespVO {
  id: number // 主键(自增策略)
  type: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  openid: string // 社交 openid
  token: string // 社交 token
  rawTokenInfo: string // 原始 Token 数据，一般是 JSON 格式
  nickname: string // 用户昵称
  avatar?: string // 用户头像
  rawUserInfo: string // 原始用户数据，一般是 JSON 格式
  code: string // 最后一次的认证 code
  state: string // 最后一次的认证 state
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** 社交绑定 Request VO，使用 code 授权码 */
export interface SocialUserBindReqVO {
  type: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  code: string // 授权码
  state: string // state
}

/** 取消社交绑定 Request VO */
export interface SocialUserUnbindReqVO {
  type: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  openid: string // 社交用户的 openid
}

/** 获取社交用户分页列表 */
export function getSocialUserPage(params: SocialUserPageReqVO) {
  return http.get<PageResult<SocialUserRespVO>>('/system/social-user/page', params)
}

/** 获取社交用户详情 */
export function getSocialUser(id: number) {
  return http.get<SocialUserRespVO>(`/system/social-user/get?id=${id}`)
}

/** 获取当前用户绑定的社交用户列表 */
export function getBindSocialUserList() {
  return http.get<Pick<SocialUserRespVO, 'avatar' | 'id' | 'nickname' | 'openid' | 'type'>[]>('/system/social-user/get-bind-list')
}

/** 绑定当前用户的社交账号 */
export function bindSocialUser(data: SocialUserBindReqVO) {
  return http.post<boolean>('/system/social-user/bind', data)
}

/** 取消当前用户的社交绑定 */
export function unbindSocialUser(data: SocialUserUnbindReqVO) {
  return http.delete<boolean>('/system/social-user/unbind', data)
}

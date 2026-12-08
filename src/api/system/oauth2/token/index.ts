import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** OAuth2 访问令牌分页 Request VO */
export interface OAuth2AccessTokenPageReqVO extends PageParam {
  userId?: number // 用户编号
  userType?: number // 用户类型，参见 UserTypeEnum 枚举
  clientId?: string // 客户端编号
}

/** OAuth2 访问令牌 Response VO */
export interface OAuth2AccessTokenRespVO {
  id: number // 编号
  accessToken: string // 访问令牌
  refreshToken: string // 刷新令牌
  userId: number // 用户编号
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  clientId: string // 客户端编号
  createTime: Date // 创建时间
  expiresTime: Date // 过期时间
}

/** 获取 OAuth2.0 令牌分页列表 */
export function getOAuth2TokenPage(params: OAuth2AccessTokenPageReqVO) {
  return http.get<PageResult<OAuth2AccessTokenRespVO>>('/system/oauth2-token/page', params)
}

/** 删除 OAuth2.0 令牌 */
export function deleteOAuth2Token(accessToken: string) {
  return http.delete<boolean>(`/system/oauth2-token/delete?accessToken=${accessToken}`)
}

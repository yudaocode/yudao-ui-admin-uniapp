import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - IM 群聊分页 Request VO */
export interface ImGroupManagerPageReqVO extends PageParam {
  name?: string // 群名称，模糊匹配
  ownerUserId?: number // 群主用户编号
  status?: number // 群状态，参见 CommonStatusEnum 枚举类（0 正常 / 1 已解散）
  banned?: boolean // 是否封禁
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 群聊封禁 Request VO */
export interface ImGroupManagerBanReqVO {
  id: number // 群编号
  reason: string // 封禁原因
}

/** 管理后台 - IM 群聊 Response VO */
export interface ImGroupManagerRespVO {
  id: number // 群编号
  name: string // 群名称
  avatar?: string // 群头像
  notice?: string // 群公告
  ownerUserId: number // 群主用户编号
  ownerNickname?: string // 群主昵称
  memberCount: number // 群成员数量
  status: number // 群状态，参见 CommonStatusEnum 枚举类
  dissolvedTime?: string // 解散时间
  banned: boolean // 是否封禁
  mutedAll?: boolean // 是否全群禁言
  bannedReason?: string // 封禁原因
  bannedTime?: string // 封禁时间
  createTime: string // 创建时间
}

/** 管理后台 - IM 群成员 Response VO */
export interface ImGroupMemberManagerRespVO {
  userId: number // 用户编号
  nickname?: string // 用户昵称
  avatar?: string // 用户头像
  displayUserName?: string // 组内显示名
  groupRemark?: string // 群备注
  silent?: boolean // 是否免打扰
  status?: number // 成员状态，参见 CommonStatusEnum 枚举类
  role?: number // 成员角色；1=群主 2=管理员 3=普通成员，参见 ImGroupMemberRoleEnum 枚举类
  joinTime?: string // 入群时间
  quitTime?: string // 退群时间
  muteEndTime?: string // 禁言到期时间
}

/** 获取群分页 */
export function getManagerGroupPage(params: ImGroupManagerPageReqVO) {
  return http.get<PageResult<ImGroupManagerRespVO>>('/im/manager/group/page', params)
}

/** 获取群详情 */
export function getManagerGroup(id: number) {
  return http.get<ImGroupManagerRespVO>('/im/manager/group/get', { id })
}

/** 封禁群 */
export function banManagerGroup(data: ImGroupManagerBanReqVO) {
  return http.put<boolean>('/im/manager/group/ban', data)
}

/** 解封群 */
export function unbanManagerGroup(id: number) {
  return http.put<boolean>('/im/manager/group/unban', undefined, { id })
}

/** 解散群 */
export function dissolveManagerGroup(id: number) {
  return http.delete<boolean>('/im/manager/group/dissolve', undefined, { id })
}

/** 获取群成员列表 */
export function getManagerGroupMemberList(groupId: number) {
  return http.get<ImGroupMemberManagerRespVO[]>('/im/manager/group/member/list', { groupId })
}

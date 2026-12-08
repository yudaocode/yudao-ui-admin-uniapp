import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - IM 好友关系分页 Request VO */
export interface ImFriendManagerPageReqVO extends PageParam {
  userId?: number // 用户编号
  friendUserId?: number // 好友用户编号
  status?: number // 好友状态，参见 CommonStatusEnum 枚举类
  silent?: boolean // 是否免打扰
  addTime?: string[] // 添加好友时间
}

/** 管理后台 - IM 好友关系 Response VO */
export interface ImFriendManagerRespVO {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称
  friendUserId: number // 好友用户编号
  friendNickname?: string // 好友昵称
  displayName?: string // 好友展示备注
  addSource?: number // 添加来源，参见 ImFriendAddSourceEnum 枚举类
  silent: boolean // 是否免打扰
  pinned: boolean // 是否置顶联系人
  blocked: boolean // 是否拉黑
  status: number // 好友状态，参见 CommonStatusEnum 枚举类
  addTime?: string // 添加好友时间
  deleteTime?: string // 删除好友时间
  createTime: string // 创建时间
}

/** 获取好友关系分页 */
export function getManagerFriendPage(params: ImFriendManagerPageReqVO) {
  return http.get<PageResult<ImFriendManagerRespVO>>('/im/manager/friend/page', params)
}

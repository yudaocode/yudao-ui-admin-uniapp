import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - IM 频道消息分页 Request VO */
export interface ImChannelMessagePageReqVO extends PageParam {
  channelId?: number // 频道编号
  materialId?: number // 素材编号
  sendTime?: string[] // 发送时间
}

/** 管理后台 - IM 频道消息推送 Request VO */
export interface ImChannelMessageSendReqVO {
  materialId: number // 素材编号
  receiverUserIds?: number[] // 接收人编号列表；为空表示全员
}

/** 管理后台 - IM 频道消息 Response VO */
export interface ImChannelMessageRespVO {
  id: number // 编号
  channelId: number // 频道编号
  channelName?: string // 频道名称（关联查询填充）
  materialId: number // 素材编号
  materialTitle?: string // 素材标题（关联查询填充）
  materialCoverUrl?: string // 素材封面 URL（关联查询填充）
  type: number // 消息类型，参见 ImContentTypeEnum 枚举类
  content?: string // 消息内容；payload JSON 快照
  receiverUserIds?: number[] // 接收人编号列表；为空表示全员
  sendTime: string // 发送时间
}

/** 立即推送频道消息 */
export function sendManagerChannelMessage(data: ImChannelMessageSendReqVO) {
  return http.post<number>('/im/manager/channel-message/send', data)
}

/** 删除频道消息 */
export function deleteManagerChannelMessage(id: number) {
  return http.delete<boolean>('/im/manager/channel-message/delete', undefined, { id })
}

/** 获取频道消息分页 */
export function getManagerChannelMessagePage(params: ImChannelMessagePageReqVO) {
  return http.get<PageResult<ImChannelMessageRespVO>>('/im/manager/channel-message/page', params)
}

/** 获取频道消息详情 */
export function getManagerChannelMessage(id: number) {
  return http.get<ImChannelMessageRespVO>(`/im/manager/channel-message/get?id=${id}`)
}

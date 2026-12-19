import type {
  ImConversationType,
  ImRtcCallEndReason,
  ImRtcParticipantStatus,
} from '@/utils/constants'
import { ImContentType } from '@/utils/constants'

export type ImConversationTypeValue = (typeof ImConversationType)[keyof typeof ImConversationType]
export type ImRtcCallEndReasonValue = (typeof ImRtcCallEndReason)[keyof typeof ImRtcCallEndReason]
export type ImRtcParticipantStatusValue = (typeof ImRtcParticipantStatus)[keyof typeof ImRtcParticipantStatus]

/** 判断是否好友关系通知 */
export function isFriendNotification(type: number) {
  return type >= ImContentType.FRIEND_REQUEST_APPROVED && type <= ImContentType.FRIEND_UPDATE
}

/** 判断是否加群申请通知 */
export function isGroupRequestNotification(type: number) {
  return type === ImContentType.GROUP_REQUEST_RECEIVED
    || type === ImContentType.GROUP_REQUEST_APPROVED
    || type === ImContentType.GROUP_REQUEST_REJECTED
}

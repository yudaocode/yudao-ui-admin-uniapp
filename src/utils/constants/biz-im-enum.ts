/** IM 内容类型枚举 */
export const ImContentType = {
  TEXT: 101, // 文本
  IMAGE: 102, // 图片
  VOICE: 103, // 语音
  VIDEO: 104, // 视频
  FILE: 105, // 文件
  MERGE: 107, // 合并转发
  CARD: 108, // 名片
  FACE: 115, // 表情贴图
  MATERIAL: 125, // 频道素材（图文卡片：title + coverUrl + summary + url；详情拉 get-content）
  RECALL: 2101, // 撤回
  RECEIPT: 2200, // 回执
  READ: 2201, // 已读，多端同步
  RTC_CALL: 1601, // 通话信令统一入口
  RTC_PARTICIPANT_CONNECTED: 1602, // 通话参与者加入
  RTC_PARTICIPANT_DISCONNECTED: 1603, // 通话参与者离开
  RTC_CALL_START: 1610, // 通话开始，仅群聊
  RTC_CALL_END: 1611, // 通话结束，私聊和群聊
  FRIEND_REQUEST_APPROVED: 1201, // 好友申请被同意
  FRIEND_REQUEST_REJECTED: 1202, // 好友申请被拒绝
  FRIEND_REQUEST_RECEIVED: 1203, // 收到新的好友申请
  FRIEND_ADD: 1204, // 新增好友（双方建立关系）
  FRIEND_DELETE: 1205, // 好友被删除
  FRIEND_BLOCK: 1207, // 加入黑名单
  FRIEND_UNBLOCK: 1208, // 移出黑名单
  FRIEND_INFO_UPDATED: 1209, // 好友资料变更（昵称 / 头像）
  FRIEND_UPDATE: 1210, // 好友信息批量更新（silent / pinned）
  GROUP_CREATE: 1501, // 群创建
  GROUP_INFO_UPDATE: 1502, // 群信息变更（NAME / NOTICE 之外字段兜底）
  GROUP_REQUEST_RECEIVED: 1503, // 收到新的入群申请（私聊定向推送给群主 + 全部管理员）
  GROUP_MEMBER_QUIT: 1504, // 成员退群
  GROUP_REQUEST_APPROVED: 1505, // 入群申请被同意（私聊推给申请人 + 群主 + 全部管理员）
  GROUP_REQUEST_REJECTED: 1506, // 入群申请被拒绝（私聊推给申请人 + 群主 + 全部管理员）
  GROUP_OWNER_TRANSFER: 1507, // 群主转让
  GROUP_MEMBER_KICK: 1508, // 成员被移出
  GROUP_MEMBER_INVITE: 1509, // 成员加入
  GROUP_MEMBER_ENTER: 1510, // 自由进群（FREE 模式或申请通过后；全员广播）
  GROUP_DISSOLVE: 1511, // 群解散
  GROUP_MEMBER_MUTED: 1512, // 单成员禁言
  GROUP_MEMBER_CANCEL_MUTED: 1513, // 单成员取消禁言
  GROUP_MUTED: 1514, // 全群禁言
  GROUP_CANCEL_MUTED: 1515, // 全群取消禁言
  GROUP_MEMBER_NICKNAME_UPDATE: 1516, // 成员昵称变更（窄化到 displayUserName）
  GROUP_ADMIN_ADD: 1517, // 添加管理员
  GROUP_ADMIN_REMOVE: 1518, // 撤销管理员
  GROUP_NOTICE_UPDATE: 1519, // 群公告变更
  GROUP_NAME_UPDATE: 1520, // 群名变更
  GROUP_MEMBER_SETTING_UPDATE: 1530, // 群成员个人设置变更：silent / groupRemark 个人多端同步
  GROUP_MESSAGE_PIN: 1531, // 群消息置顶
  GROUP_MESSAGE_UNPIN: 1532, // 群消息取消置顶
  GROUP_BANNED: 1533, // 群封禁变更
} as const

/** IM 消息状态枚举 */
export const ImMessageStatus = {
  FAILED: -2, // 发送失败（前端独有）
  SENDING: -1, // 发送中（前端独有）
  NORMAL: 0, // 正常
  RECALL: 2, // 已撤回
} as const

/** IM 消息回执状态 */
export const ImMessageReceiptStatus = {
  NO_RECEIPT: 0, // 不需要回执
  PENDING: 1, // 待完成
  DONE: 2, // 已完成
} as const

/** IM 频道素材类型 */
export const ImChannelMaterialType = {
  CONTENT: 1, // 站内富文本
  LINK: 2, // 外链
} as const

/** IM 频道消息接收范围 */
export const ImChannelMessageReceiverType = {
  ALL: 'all', // 全员
  USERS: 'users', // 指定用户
} as const

export type ImChannelMessageReceiverTypeValue
  = (typeof ImChannelMessageReceiverType)[keyof typeof ImChannelMessageReceiverType]

/** IM 会话类型枚举 */
export const ImConversationType = {
  NONE: 0, // 无会话
  PRIVATE: 1, // 私聊
  GROUP: 2, // 群聊
  CHANNEL: 3, // 频道 / 公众号
} as const

/** IM 通话媒体类型 */
export const ImRtcCallMediaType = {
  VOICE: 1, // 语音
  VIDEO: 2, // 视频
} as const

/** IM 通话结束原因 */
export const ImRtcCallEndReason = {
  HANGUP: 1, // 接通后任一方主动挂断
  REJECT: 2, // 被叫接通前点拒接
  CANCEL: 3, // 主叫接通前主动取消
  NO_ANSWER: 4, // 振铃超时未接通
  BUSY: 5, // 私聊呼叫时对方正忙
  ERROR: 9, // 网络中断 / 设备失败
} as const

/** IM 通话状态 */
export const ImRtcCallStatus = {
  CREATED: 10, // 创建：私聊等被叫接听；群聊发起人已进房等其他人加入
  RUNNING: 20, // 进行中：第一个非发起人接通后进入
  ENDED: 30, // 已结束
} as const

/** IM 通话参与者状态 */
export const ImRtcParticipantStatus = {
  INVITING: 10, // 来电邀请
  JOINED: 20, // 接听 / 已加入
  REJECTED: 30, // 拒接
  NO_ANSWER: 40, // 主叫取消，被邀请方未应答
  LEFT: 50, // 挂断离开
} as const

/** IM 通话页面阶段 */
export const ImRtcCallStage = {
  IDLE: 'idle', // 无通话
  INVITING: 'inviting', // 呼出，等待对方接听
  INCOMING: 'incoming', // 来电，等待本人接听
  RUNNING: 'running', // 通话中
} as const

export type ImRtcCallStageValue = (typeof ImRtcCallStage)[keyof typeof ImRtcCallStage]

/** IM 群成员角色 */
export const ImGroupMemberRole = {
  OWNER: 1, // 群主
  ADMIN: 2, // 管理员
  NORMAL: 3, // 普通成员
} as const

/** 好友申请处理结果 */
export const ImFriendRequestHandleResult = {
  UNHANDLED: 0, // 未处理
  AGREED: 1, // 同意
  REFUSED: 2, // 拒绝
} as const

/** 加群申请处理结果 */
export const ImGroupRequestHandleResult = {
  UNHANDLED: 0, // 未处理
  AGREED: 1, // 同意
  REFUSED: 2, // 拒绝
} as const

/** 好友添加来源 */
export const ImFriendAddSource = {
  SEARCH: 1, // 搜索
  GROUP: 2, // 群聊
  QR_CODE: 3, // 扫码
  CARD: 4, // 名片
} as const

/** 加群来源 */
export const ImGroupAddSource = {
  SEARCH: 1, // 搜索
  INVITE: 2, // 邀请
  QR_CODE: 3, // 扫码
  SHARE_LINK: 4, // 分享链接
} as const

export const IM_AT_ALL_USER_ID = -1 // @全体成员的特殊用户编号

export const IM_AT_ALL_NICKNAME = '所有人' // @全体成员的展示名

/** IM WebSocket 外层帧类型 */
export const ImWebSocketMessageType = {
  NOTIFICATION: 'im-notification', // IM 通知
} as const

/** IM 转发模式 */
export const ImForwardMode = {
  SINGLE: 'single', // 逐条转发
  MERGE: 'merge', // 合并转发
} as const

/** 判断是否群广播事件 */
export function isGroupNotification(type: number): boolean {
  return type >= ImContentType.GROUP_CREATE
    && type <= ImContentType.GROUP_BANNED
    && type !== ImContentType.GROUP_MEMBER_SETTING_UPDATE
}

/** 判断是否好友会话提示 */
export function isFriendChatTip(type: number): boolean {
  return type === ImContentType.FRIEND_ADD || type === ImContentType.FRIEND_DELETE
}

/** 判断是否通话提示 */
export function isRtcCallTip(type: number): boolean {
  return type === ImContentType.RTC_CALL_START || type === ImContentType.RTC_CALL_END
}

const IM_NORMAL_MESSAGE_TYPES: number[] = [
  ImContentType.TEXT,
  ImContentType.IMAGE,
  ImContentType.VOICE,
  ImContentType.VIDEO,
  ImContentType.FILE,
  ImContentType.MERGE,
  ImContentType.CARD,
  ImContentType.FACE,
  ImContentType.MATERIAL,
] // 用户主动发送、需要计入未读的普通消息类型

/** 判断是否普通消息 */
export function isNormalMessage(type: number): boolean {
  return IM_NORMAL_MESSAGE_TYPES.includes(type)
}

/** OA 公告类型 */
export const OA_ANNOUNCEMENT_TYPE = {
  ANNOUNCEMENT: 1, // 公告
  NOTICE: 2, // 通知
  VOTE: 3, // 投票
} as const

/** OA 优先级 */
export const OA_PRIORITY = {
  NORMAL: 1, // 一般
  IMPORTANT: 2, // 重要
  URGENT: 3, // 紧急
} as const

/** OA 笔记类型 */
export const OA_NOTE_TYPE = {
  MINE: 1, // 我的笔记
  COMPANY: 2, // 公司笔记
  SHARED: 3, // 共享笔记
} as const

/** OA 日程类型 */
export const OA_SCHEDULE_TYPE = {
  REMINDER: 1, // 日程提醒
  HOLIDAY: 2, // 假日安排
} as const

/** OA 计划类型 */
export const OA_PLAN_TYPE = {
  DAY: 1, // 日计划
  WEEK: 2, // 周计划
  MONTH: 3, // 月计划
} as const

/** OA 计划状态 */
export const OA_PLAN_STATUS = {
  UNFINISHED: 1, // 未完成
  FINISHED: 2, // 已完成
  CANCELED: 3, // 已取消
} as const

/** OA 任务类型 */
export const OA_TASK_TYPE = {
  WORK: 1, // 公事
  PERSONAL: 2, // 私事
} as const

/** OA 任务状态 */
export const OA_TASK_STATUS = {
  NEW: 1, // 新任务
  RECEIVED: 2, // 已接收
  IN_PROGRESS: 3, // 进行中
  SUBMITTED: 4, // 已提交
  COMPLETED: 5, // 已完成
} as const

/** OA 工作汇报类型 */
export const OA_WORK_REPORT_TYPE = {
  DAILY: 1, // 日报
  WEEKLY: 2, // 周报
  MONTHLY: 3, // 月报
} as const

/** OA 工作汇报状态 */
export const OA_WORK_REPORT_STATUS = {
  DRAFT: 1, // 草稿
  SUBMITTED: 2, // 已提交
} as const

/** OA 考勤类型 */
export const OA_ATTENDANCE_TYPE = {
  CLOCK_IN: 1, // 上班打卡
  CLOCK_OUT: 2, // 下班打卡
  LEAVE: 3, // 请假
  TRAVEL: 4, // 出差
} as const

/** OA 考勤状态 */
export const OA_ATTENDANCE_STATUS = {
  NORMAL: 1, // 正常
  LATE: 2, // 迟到
  EARLY: 3, // 早退
  LEAVE: 4, // 请假
  TRAVEL: 5, // 出差
} as const

/** OA 收文类型 */
export const OA_OFFICIAL_DOC_RECEIVE_TYPE = {
  MAIN: 0, // 主送
  COPY: 1, // 抄送
} as const

/** OA 车辆还车状态 */
export const OA_VEHICLE_RETURN_STATUS = {
  NOT_EFFECTIVE: 0, // 未生效
  PENDING_RETURN: 1, // 待还车
  RETURNING: 2, // 还车中
  RETURNED: 3, // 已还车
} as const

/** OA 会议室状态 */
export const OA_MEETING_ROOM_STATUS = {
  NORMAL: 0, // 正常
  MAINTENANCE: 1, // 维修中
  DISABLED: 2, // 不可用
} as const

/** OA 会议室预定使用状态 */
export const OA_MEETING_ROOM_USE_STATUS = {
  PENDING: 0, // 待使用
  IN_USE: 1, // 使用中
  COMPLETED: 2, // 已完成
  CANCELLED: 3, // 已取消
} as const

/** OA 会议室可预定范围 */
export const OA_MEETING_ROOM_BOOKING_SCOPE = {
  ALL: 0, // 全部成员
  SPECIFIED: 1, // 指定成员
} as const

/** OA 用印申请类型 */
export const OA_SEAL_APPLY_TYPE = {
  CONTRACT: 1, // 合同用印
  AGREEMENT: 2, // 协议用印
  CERTIFICATE: 3, // 证明用印
  AUTHORIZATION: 4, // 授权用印
  OTHER: 5, // 其他用印
} as const

/** OA 用印方式 */
export const OA_SEAL_USE_MODE = {
  ONSITE: 1, // 现场用印
  BORROW: 2, // 外借
} as const

/** OA 讨论类型 */
export const OA_DISCUSSION_TYPE = {
  ANNOUNCEMENT: 1, // 公告
  DISCUSSION: 2, // 讨论
  VOTE: 3, // 投票
} as const

export const OA_FILE_PARENT_ID_ROOT = 0 // OA 云盘根目录编号

/** OA 云盘节点类型 */
export const OA_FILE_NODE_TYPE = {
  FOLDER: 0, // 文件夹
  FILE: 1, // 文件
} as const

/** OA 云盘权限等级 */
export const OA_FILE_PERMISSION_LEVEL = {
  READ: 1, // 只读
  DOWNLOAD: 2, // 下载
  EDIT: 3, // 编辑
  MANAGE: 4, // 管理
} as const

/** OA 云盘共享主体类型 */
export const OA_FILE_SUBJECT_TYPE = {
  USER: 1, // 用户
  DEPT: 2, // 部门
} as const

/** OA 云盘文件范围 */
export const OA_FILE_SCOPE = {
  MY: 'my', // 我的文件
  SHARED: 'shared', // 共享文件
  FAVORITE: 'favorite', // 我的收藏
  RECYCLE: 'recycle', // 回收站
} as const

/** OA 云盘文件分类 */
export const OA_FILE_CATEGORY = {
  ALL: 0, // 全部
  IMAGE: 1, // 图片
  DOCUMENT: 2, // 文档
  VIDEO: 3, // 视频
  AUDIO: 4, // 音频
  ARCHIVE: 5, // 压缩包
  OTHER: 6, // 其他
} as const

/** OA 邮箱文件夹标识 */
export const OA_MAIL_FOLDER_KEY = {
  INBOX: 'INBOX', // 收件箱
  UNREAD: 'UNREAD', // 未读邮件
  SENT: 'SENT', // 已发送
  DRAFTS: 'DRAFTS', // 草稿箱
  TRASH: 'TRASH', // 已删除
} as const

/** OA 邮箱写信方式 */
export const OA_MAIL_COMPOSE_MODE = {
  NEW: 'new', // 新邮件
  DRAFT: 'draft', // 编辑草稿
  REPLY: 'reply', // 回复
  REPLY_ALL: 'replyAll', // 回复全部
  FORWARD: 'forward', // 转发
} as const

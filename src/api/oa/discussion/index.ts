import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** OA 投票选项 Response VO */
export interface OaVoteOptionRespVO {
  id: number // 投票选项编号
  title: string // 选项标题
  color?: string // 选项颜色
  sort: number // 显示顺序
  voteCount?: number // 投票数
  voted?: boolean // 当前用户是否已选择
  voterUserNames?: string[] // 投票人用户昵称列表
}

/** OA 投票选项新增/修改 Request VO */
export interface OaVoteOptionSaveReqVO {
  title: string // 选项标题
  color?: string // 选项颜色
  sort: number // 显示顺序
}

/** OA 讨论新增/修改 Request VO */
export interface OaDiscussionSaveReqVO {
  id?: number // 讨论编号
  type: number // 讨论类型，参见 OaDiscussionTypeEnum 枚举
  title: string // 标题
  content?: string // 内容
  fileUrls: string[] // 附件地址列表
  voteMultiple?: boolean // 投票是否允许多选
  voteStartTime?: Date // 投票开始时间
  voteEndTime?: Date // 投票结束时间
  voteOptions?: OaVoteOptionSaveReqVO[] // 投票选项列表
}

/** OA 讨论 Response VO */
export interface OaDiscussionRespVO {
  id: number // 讨论编号
  userId?: number // 发布人用户编号
  userName?: string // 发布人用户昵称
  type: number // 讨论类型
  title: string // 标题
  content?: string // 内容
  fileUrls: string[] // 附件地址列表
  visitCount?: number // 访问次数
  replyCount?: number // 回复数
  likeCount?: number // 点赞数
  liked?: boolean // 当前用户是否已点赞
  likeUserNames?: string[] // 点赞人用户昵称列表
  voteMultiple?: boolean // 投票是否允许多选
  voteStartTime?: Date // 投票开始时间
  voteEndTime?: Date // 投票结束时间
  voteOptions?: OaVoteOptionRespVO[] // 投票选项列表
  createTime: Date // 创建时间
}

/** OA 讨论回复 */
export interface OaDiscussionReplyRespVO {
  id?: number // 回复编号
  discussionId: number // 讨论编号
  userId?: number // 回复人用户编号
  userName?: string // 回复人用户昵称
  parentId?: number // 父回复编号
  replyUserId?: number // 被回复人用户编号
  replyUserName?: string // 被回复人用户昵称
  content: string // 回复内容
  likeCount?: number // 点赞数
  liked?: boolean // 当前用户是否已点赞
  likeUserNames?: string[] // 点赞人用户昵称列表
  createTime?: Date // 创建时间
  children?: OaDiscussionReplyRespVO[] // 楼层内的子回复
}

/** OA 讨论分页 Request VO */
export interface OaDiscussionPageReqVO extends PageParam {
  title?: string // 标题
  type?: number // 讨论类型，参见 OaDiscussionTypeEnum 枚举
  userId?: number // 发布人用户编号
  createTime?: string[] // 创建时间范围
}

/** OA 讨论回复分页 Request VO */
export interface OaDiscussionReplyPageReqVO extends PageParam {
  discussionId: number // 讨论编号
  userId?: number // 回复人用户编号
}

/** 查询讨论分页 */
export function getDiscussionPage(params: OaDiscussionPageReqVO) {
  return http.get<PageResult<OaDiscussionRespVO>>('/oa/discussion/page', params)
}

/** 查询管理范围内的讨论分页 */
export function getDiscussionManagePage(params: OaDiscussionPageReqVO) {
  return http.get<PageResult<OaDiscussionRespVO>>('/oa/discussion/manage-page', params)
}

/** 查询讨论详情，visit 为 true 时记录本次访问 */
export function getDiscussion(id: number, visit = false) {
  return http.get<OaDiscussionRespVO>(`/oa/discussion/get?id=${id}&visit=${visit}`)
}

/** 新增讨论 */
export function createDiscussion(data: OaDiscussionSaveReqVO) {
  return http.post<number>('/oa/discussion/create', data)
}

/** 更新讨论 */
export function updateDiscussion(data: OaDiscussionSaveReqVO) {
  return http.put<boolean>('/oa/discussion/update', data)
}

/** 删除讨论 */
export function deleteDiscussion(id: number) {
  return http.delete<boolean>(`/oa/discussion/delete?id=${id}`)
}

/** 查询讨论回复分页，sortOrder 控制楼层时间排序 */
export function getDiscussionReplyPage(params: OaDiscussionReplyPageReqVO, sortOrder: 'asc' | 'desc' = 'asc') {
  return http.get<PageResult<OaDiscussionReplyRespVO>>('/oa/discussion-reply/page', {
    ...params,
    // SortablePageParam 的列表参数按 Spring 下标风格传递
    'sortingFields[0].field': 'createTime',
    'sortingFields[0].order': sortOrder,
  })
}

/** 新增讨论回复，parentId 为 0 表示主回复 */
export function createDiscussionReply(data: { discussionId: number, parentId?: number, content: string }) {
  return http.post<number>('/oa/discussion-reply/create', data)
}

/** 删除讨论回复 */
export function deleteDiscussionReply(id: number) {
  return http.delete<boolean>(`/oa/discussion-reply/delete?id=${id}`)
}

/** 参与讨论投票 */
export function voteDiscussion(discussionId: number, optionIds: number[]) {
  return http.post<boolean>('/oa/discussion-vote/create', { discussionId, optionIds })
}

/** 点赞讨论或主回复 */
export function createDiscussionLike(discussionId?: number, replyId?: number) {
  return http.post<boolean>('/oa/discussion-like/create', { discussionId, replyId })
}

/** 取消讨论或主回复点赞 */
export function deleteDiscussionLike(discussionId?: number, replyId?: number) {
  return http.delete<boolean>('/oa/discussion-like/delete', undefined, { discussionId, replyId })
}

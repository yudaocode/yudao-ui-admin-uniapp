import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 会话信息 */
export interface Session {
  id: number // 编号
  agentId: number // Agent 编号
  agentName?: string // Agent 名称
  agentAvatar?: string // Agent 头像
  userId: number // 用户编号
  userNickname?: string // 用户昵称
  title: string // 标题
  pinned?: boolean // 是否置顶
  pinnedTime?: string // 置顶时间
  modelId?: number // 会话选用的模型编号
  modelName?: string // 会话选用的模型名称
  messageCount?: number // 消息数，仅管理端分页返回
  createTime: string // 创建时间
  updateTime: string // 更新时间
}

/** 创建【我的】会话 */
export function createSessionMy(agentId: number) {
  return http.post<number>('/ai1/session/create-my', { agentId })
}

/** 修改【我的】会话（标题、置顶） */
export function updateSessionMy(data: { id: number, title?: string, pinned?: boolean }) {
  return http.put<boolean>('/ai1/session/update-my', data)
}

/** 切换【我的】会话模型，modelId 为空时恢复 Agent 默认模型 */
export function updateSessionModelMy(data: { id: number, modelId?: number }) {
  return http.put<boolean>('/ai1/session/update-model-my', data)
}

/** 获得【我的】会话 */
export function getSessionMy(id: number) {
  return http.get<Session>(`/ai1/session/get-my?id=${id}`)
}

/** 删除【我的】会话 */
export function deleteSessionMy(id: number) {
  return http.delete<boolean>(`/ai1/session/delete-my?id=${id}`)
}

/** 获得【我的】会话列表 */
export function getSessionMyList(agentId?: number) {
  return http.get<Session[]>('/ai1/session/my-list', { agentId })
}

/** 获得会话分页（管理端） */
export function getSessionPage(params: PageParam) {
  return http.get<PageResult<Session>>('/ai1/session/page', params)
}

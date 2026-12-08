import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const baseUrl = '/system/notice'

/** 通知公告分页 Request VO */
export interface NoticePageReqVO extends PageParam {
  title?: string // 通知公告名称，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举类
}

/** 通知公告创建/修改 Request VO */
export interface NoticeSaveReqVO {
  id?: number // 岗位公告编号
  title: string // 公告标题
  type: number // 公告类型，参见 NoticeTypeEnum 枚举
  content: string // 公告内容
  status: number // 状态，参见 CommonStatusEnum 枚举类
}

/** 通知公告信息 Response VO */
export interface NoticeRespVO {
  id: number // 通知公告序号
  title: string // 公告标题
  type: number // 公告类型，参见 NoticeTypeEnum 枚举
  content: string // 公告内容
  status: number // 状态，参见 CommonStatusEnum 枚举类
  createTime: Date // 创建时间
}

/** 获取通知公告分页列表 */
export function getNoticePage(params: NoticePageReqVO) {
  return http.get<PageResult<NoticeRespVO>>(`${baseUrl}/page`, params)
}

/** 获取通知公告详情 */
export function getNotice(id: number) {
  return http.get<NoticeRespVO>(`${baseUrl}/get?id=${id}`)
}

/** 创建通知公告 */
export function createNotice(data: NoticeSaveReqVO) {
  return http.post<number>(`${baseUrl}/create`, data)
}

/** 更新通知公告 */
export function updateNotice(data: NoticeSaveReqVO) {
  return http.put<boolean>(`${baseUrl}/update`, data)
}

/** 删除通知公告 */
export function deleteNotice(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete?id=${id}`)
}

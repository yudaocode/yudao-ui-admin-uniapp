import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - IM 频道分页 Request VO */
export interface ImChannelPageReqVO extends PageParam {
  code?: string // 频道业务码
  name?: string // 频道名称
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 管理后台 - IM 频道新增 / 修改 Request VO */
export interface ImChannelSaveReqVO {
  id?: number // 编号
  code: string // 频道业务码；唯一
  name: string // 频道名称
  avatar?: string // 频道头像
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 管理后台 - IM 频道 Response VO */
export interface ImChannelRespVO {
  id: number // 编号
  code: string // 频道业务码
  name: string // 频道名称
  avatar?: string // 频道头像
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询频道分页 */
export function getManagerChannelPage(params: ImChannelPageReqVO) {
  return http.get<PageResult<ImChannelRespVO>>('/im/manager/channel/page', params)
}

/** 查询频道 */
export function getManagerChannel(id: number) {
  return http.get<ImChannelRespVO | null>('/im/manager/channel/get', { id })
}

/** 新增频道 */
export function createManagerChannel(data: ImChannelSaveReqVO) {
  return http.post<number>('/im/manager/channel/create', data)
}

/** 更新频道 */
export function updateManagerChannel(data: ImChannelSaveReqVO) {
  return http.put<boolean>('/im/manager/channel/update', data)
}

/** 删除频道 */
export function deleteManagerChannel(id: number) {
  return http.delete<boolean>('/im/manager/channel/delete', undefined, { id })
}

/** 查询频道精简列表 */
export function getSimpleChannelList(status?: number) {
  return http.get<ImChannelRespVO[]>('/im/manager/channel/simple-list', { status })
}

import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const baseUrl = '/bpm/user-group'

/** 用户组分页 Request VO */
export interface BpmUserGroupPageReqVO extends PageParam {
  id?: number // 编号
  name?: string // 组名
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** 用户组创建/修改 Request VO */
export interface BpmUserGroupSaveReqVO {
  id?: number // 编号
  name: string // 组名
  description: string // 描述
  userIds: number[] // 成员用户编号数组
  status: number // 状态
}

/** 用户组 Response VO */
export interface BpmUserGroupRespVO {
  id: number // 编号
  name: string // 组名
  description: string // 描述
  userIds: number[] // 成员用户编号数组
  status: number // 状态
  createTime: Date // 创建时间
}

/** 查询用户组分页 */
export function getUserGroupPage(params: BpmUserGroupPageReqVO) {
  return http.get<PageResult<BpmUserGroupRespVO>>(`${baseUrl}/page`, params)
}

/** 查询用户组 */
export function getUserGroup(id: number) {
  return http.get<BpmUserGroupRespVO | null>(`${baseUrl}/get?id=${id}`)
}

/** 新增用户组 */
export function createUserGroup(data: BpmUserGroupSaveReqVO) {
  return http.post<number>(`${baseUrl}/create`, data)
}

/** 更新用户组 */
export function updateUserGroup(data: BpmUserGroupSaveReqVO) {
  return http.put<boolean>(`${baseUrl}/update`, data)
}

/** 删除用户组 */
export function deleteUserGroup(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete?id=${id}`)
}

/** 查询用户组精简列表 */
export function getSimpleUserGroupList() {
  return http.get<BpmUserGroupRespVO[]>(`${baseUrl}/simple-list`)
}

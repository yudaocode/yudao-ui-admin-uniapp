import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 用户分组分页 Request VO */
export interface MemberGroupPageReqVO extends PageParam {
  name?: string // 名称
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 用户分组创建 Request VO */
export interface MemberGroupCreateReqVO {
  name: string // 名称
  remark?: string // 备注
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 用户分组更新 Request VO */
export interface MemberGroupUpdateReqVO {
  id: number // 编号
  name: string // 名称
  remark?: string // 备注
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 用户分组 Response VO */
export interface MemberGroupRespVO {
  id: number // 编号
  name: string // 名称
  remark: string // 备注
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: string // 创建时间
}

/** 用户分组精简 Response VO */
export interface MemberGroupSimpleRespVO {
  id: number // 编号
  name: string // 名称
}

/** 新增用户分组 */
export function createGroup(data: MemberGroupCreateReqVO) {
  return http.post<number>('/member/group/create', data)
}

/** 更新用户分组 */
export function updateGroup(data: MemberGroupUpdateReqVO) {
  return http.put<boolean>('/member/group/update', data)
}

/** 删除用户分组 */
export function deleteGroup(id: number) {
  return http.delete<boolean>(`/member/group/delete?id=${id}`)
}

/** 查询用户分组 */
export function getGroup(id: number) {
  return http.get<MemberGroupRespVO>(`/member/group/get?id=${id}`)
}

/** 查询用户分组精简列表，只包含被开启的用户分组 */
export function getSimpleGroupList() {
  return http.get<MemberGroupSimpleRespVO[]>('/member/group/list-all-simple')
}

/** 查询用户分组分页 */
export function getGroupPage(params: MemberGroupPageReqVO) {
  return http.get<PageResult<MemberGroupRespVO>>('/member/group/page', params)
}

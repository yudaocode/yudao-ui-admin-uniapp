import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - IM 用户表情分页 Request VO */
export interface ImFaceUserItemManagerPageReqVO extends PageParam {
  userId?: number // 所属用户编号
  name?: string // 表情名，模糊匹配
  createTime?: string[] // 添加时间
}

/** 管理后台 - IM 用户表情 Response VO */
export interface ImFaceUserItemManagerRespVO {
  id: number // 编号
  userId: number // 所属用户编号
  userNickname?: string // 所属用户昵称
  url: string // 表情图 URL
  name?: string // 表情名
  width?: number // 渲染宽度（像素）
  height?: number // 渲染高度（像素）
  createTime: string // 添加时间
}

/** 查询用户表情分页 */
export function getManagerFaceUserItemPage(params: ImFaceUserItemManagerPageReqVO) {
  return http.get<PageResult<ImFaceUserItemManagerRespVO>>('/im/manager/face-user-item/page', params)
}

/** 删除用户表情 */
export function deleteManagerFaceUserItem(id: number) {
  return http.delete<boolean>('/im/manager/face-user-item/delete', undefined, { id })
}

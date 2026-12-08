import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - IM 表情包项分页 Request VO */
export interface ImFacePackItemPageReqVO extends PageParam {
  packId?: number // 所属表情包编号
  name?: string // 表情名，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举类
}

/** 管理后台 - IM 表情包项新增 / 修改 Request VO */
export interface ImFacePackItemSaveReqVO {
  id?: number // 编号（修改时必填）
  packId: number // 所属表情包编号
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举类（0 启用 / 1 禁用）
}

/** 管理后台 - IM 表情包项 Response VO */
export interface ImFacePackItemRespVO {
  id: number // 编号
  packId: number // 所属表情包编号
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举类
  createTime: string // 创建时间
}

/** 获取表情分页 */
export function getManagerFacePackItemPage(params: ImFacePackItemPageReqVO) {
  return http.get<PageResult<ImFacePackItemRespVO>>('/im/manager/face-pack-item/page', params)
}

/** 获取表情详情 */
export function getManagerFacePackItem(id: number) {
  return http.get<ImFacePackItemRespVO>('/im/manager/face-pack-item/get', { id })
}

/** 新增表情 */
export function createManagerFacePackItem(data: ImFacePackItemSaveReqVO) {
  return http.post<number>('/im/manager/face-pack-item/create', data)
}

/** 修改表情 */
export function updateManagerFacePackItem(data: ImFacePackItemSaveReqVO) {
  return http.put<boolean>('/im/manager/face-pack-item/update', data)
}

/** 删除表情 */
export function deleteManagerFacePackItem(id: number) {
  return http.delete<boolean>('/im/manager/face-pack-item/delete', undefined, { id })
}

/** 批量删除表情 */
export function deleteManagerFacePackItemList(ids: number[]) {
  return http.delete<boolean>('/im/manager/face-pack-item/delete-list', undefined, { ids: ids.join(',') })
}

import { http } from '@/http/http'

/** IM 个人表情 Response VO */
export interface ImFaceUserItemRespVO {
  id: number // 编号
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
}

/** IM 个人表情新增 Request VO */
export interface ImFaceUserItemSaveReqVO {
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
}

/** 查询当前用户的个人表情列表 */
export function getFaceUserItemList() {
  return http.get<ImFaceUserItemRespVO[]>('/im/face-user-item/list')
}

/** 新增个人表情 */
export function createFaceUserItem(data: ImFaceUserItemSaveReqVO) {
  return http.post<number>('/im/face-user-item/create', data)
}

/** 删除个人表情 */
export function deleteFaceUserItem(id: number) {
  return http.delete<boolean>('/im/face-user-item/delete', undefined, { id })
}

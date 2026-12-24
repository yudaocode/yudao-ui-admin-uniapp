import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 岗位分页 Request VO */
export interface PostPageReqVO extends PageParam {
  code?: string // 岗位编码，模糊匹配
  name?: string // 岗位名称，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举
}

/** 岗位创建/修改 Request VO */
export interface PostSaveReqVO {
  id?: number // 岗位编号
  name: string // 岗位名称
  code: string // 岗位编码
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** 岗位信息 Response VO */
export interface PostRespVO {
  id: number // 岗位序号
  name: string // 岗位名称
  code: string // 岗位编码
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 岗位信息的精简 Response VO */
export interface PostSimpleRespVO {
  id: number // 岗位序号
  name: string // 岗位名称
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 查询岗位分页 */
export function getPostPage(params: PostPageReqVO) {
  return http.get<PageResult<PostRespVO>>('/system/post/page', params)
}

/** 查询岗位精简列表 */
export function getSimplePostList() {
  return http.get<PostSimpleRespVO[]>('/system/post/simple-list')
}

/** 查询岗位 */
export function getPost(id: number) {
  return http.get<PostRespVO>(`/system/post/get?id=${id}`)
}

/** 新增岗位 */
export function createPost(data: PostSaveReqVO) {
  return http.post<number>('/system/post/create', data)
}

/** 更新岗位 */
export function updatePost(data: PostSaveReqVO) {
  return http.put<boolean>('/system/post/update', data)
}

/** 删除岗位 */
export function deletePost(id: number) {
  return http.delete<boolean>(`/system/post/delete?id=${id}`)
}

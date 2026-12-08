import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - IM 频道素材分页 Request VO */
export interface ImChannelMaterialPageReqVO extends PageParam {
  channelId?: number // 频道编号
  type?: number // 内容类型，参见 ImChannelMaterialTypeEnum 枚举类
  title?: string // 标题
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 频道素材新增 / 修改 Request VO */
export interface ImChannelMaterialSaveReqVO {
  id?: number // 编号（修改时必填）
  channelId: number // 频道编号
  type: number // 内容类型，参见 ImChannelMaterialTypeEnum 枚举类
  title: string // 标题
  coverUrl?: string // 封面图
  summary?: string // 摘要
  content?: string // 正文；富文本 HTML
  url?: string // 跳转链接；为空表示走客户端内置详情页
}

/** 管理后台 - IM 频道素材 Response VO */
export interface ImChannelMaterialRespVO {
  id: number // 编号
  channelId: number // 频道编号
  channelName?: string // 频道名称（关联查询填充）
  type: number // 内容类型，参见 ImChannelMaterialTypeEnum 枚举类
  title: string // 标题
  coverUrl?: string // 封面图
  summary?: string // 摘要
  content?: string // 正文；富文本 HTML
  url?: string // 跳转链接
  createTime: string // 创建时间
}

/** 获取素材分页 */
export function getManagerChannelMaterialPage(params: ImChannelMaterialPageReqVO) {
  return http.get<PageResult<ImChannelMaterialRespVO>>('/im/manager/channel-material/page', params)
}

/** 获取指定频道下的素材精简列表 */
export function getSimpleManagerChannelMaterialList(channelId: number) {
  return http.get<ImChannelMaterialRespVO[]>('/im/manager/channel-material/simple-list', { channelId })
}

/** 获取素材详情 */
export function getManagerChannelMaterial(id: number) {
  return http.get<ImChannelMaterialRespVO>('/im/manager/channel-material/get', { id })
}

/** 新增素材 */
export function createManagerChannelMaterial(data: ImChannelMaterialSaveReqVO) {
  return http.post<number>('/im/manager/channel-material/create', data)
}

/** 修改素材 */
export function updateManagerChannelMaterial(data: ImChannelMaterialSaveReqVO) {
  return http.put<boolean>('/im/manager/channel-material/update', data)
}

/** 删除素材 */
export function deleteManagerChannelMaterial(id: number) {
  return http.delete<boolean>('/im/manager/channel-material/delete', undefined, { id })
}

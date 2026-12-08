import type { PageParam, PageResult } from '@/http/types'
import type { PmsKnowledgeInteractionItemRespVO } from '../types'
import { http } from '@/http/http'

/** 知识收藏（关注）分页 Request VO */
export interface PmsKnowledgeFavoritePageReqVO extends PageParam {
  type?: number // 对象类型
}

/** 知识收藏（关注）保存 Request VO */
export interface PmsKnowledgeFavoriteSaveReqVO {
  type: number // 对象类型
  entityId: number // 对象编号
}

/** 关注知识对象 */
export function createKnowledgeFavorite(data: PmsKnowledgeFavoriteSaveReqVO) {
  return http.post<boolean>('/pms/kb/favorite/create', data)
}

/** 取消关注知识对象 */
export function deleteKnowledgeFavorite(type: number, entityId: number) {
  return http.delete<boolean>('/pms/kb/favorite/delete', undefined, { type, entityId })
}

/** 查询关注列表分页 */
export function getKnowledgeFavoritePage(params: PmsKnowledgeFavoritePageReqVO) {
  return http.get<PageResult<PmsKnowledgeInteractionItemRespVO>>('/pms/kb/favorite/page', params)
}

/** 查询指定知识库内的关注内容 */
export function getKnowledgeFavoriteList(libraryId: number) {
  return http.get<PmsKnowledgeInteractionItemRespVO[]>('/pms/kb/favorite/list', { libraryId })
}

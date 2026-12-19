import type { PageParam, PageResult } from '@/http/types'
import type { PmsKnowledgeInteractionItemRespVO } from '../types'
import { http } from '@/http/http'

/** 知识收藏（关注）分页 Request VO */
export interface PmsKnowledgeFavoritePageReqVO extends PageParam {
  type?: number // 对象类型，参见 PmsKnowledgeObjectTypeEnum 枚举
}

/** 知识收藏（关注）保存 Request VO */
export interface PmsKnowledgeFavoriteSaveReqVO {
  type: number // 对象类型，参见 PmsKnowledgeObjectTypeEnum 枚举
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

/** 查询我的关注分页 */
export function getKnowledgeFavoritePage(params: PmsKnowledgeFavoritePageReqVO) {
  return http.get<PageResult<PmsKnowledgeInteractionItemRespVO>>('/pms/kb/favorite/page', params)
}

/** 查询知识库内我的关注列表 */
export function getKnowledgeFavoriteList(libraryId: number) {
  return http.get<PmsKnowledgeInteractionItemRespVO[]>('/pms/kb/favorite/list', { libraryId })
}

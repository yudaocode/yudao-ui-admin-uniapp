import { http } from '@/http/http'

/** AI 短剧画布、3D 导演工程：revision 为 0 表示还没有保存过 */
export interface DramaCanvasRevision<T = any> {
  revision: number // 修订号
  document?: T // 文档：画布为 DramaCanvasDocument，3D 导演为 DirectorDocument
}

/** AI 短剧画布保存请求 */
export interface DramaCanvasSaveReq<T = any> {
  projectId: number // 项目编号
  revision: number // 加载时的修订号：不一致时后端拒绝
  document: T // 画布文档
}

/** AI 短剧 3D 导演工程保存请求 */
export interface DramaDirectorSaveReq<T = any> {
  projectId: number // 项目编号
  nodeId: string // 预演节点编号
  revision: number // 加载时的修订号：不一致时后端拒绝
  document: T // 导演工程
}

/** 获得画布 */
export function getDramaCanvas<T = any>(projectId: number) {
  return http.get<DramaCanvasRevision<T>>(`/ai1/drama/canvas/get?projectId=${projectId}`)
}

/** 保存画布：返回新的修订号 */
export function saveDramaCanvas<T = any>(data: DramaCanvasSaveReq<T>) {
  return http.put<number>('/ai1/drama/canvas/save', data)
}

/** 获得预演节点的 3D 导演工程 */
export function getDramaDirector<T = any>(projectId: number, nodeId: string) {
  return http.get<DramaCanvasRevision<T>>(`/ai1/drama/canvas/get-director?projectId=${projectId}&nodeId=${encodeURIComponent(nodeId)}`)
}

/** 保存 3D 导演工程：返回新的修订号 */
export function saveDramaDirector<T = any>(data: DramaDirectorSaveReq<T>) {
  return http.put<number>('/ai1/drama/canvas/save-director', data)
}

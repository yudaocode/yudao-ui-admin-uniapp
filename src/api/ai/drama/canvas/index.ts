import { http } from '@/http/http'

/** AI 短剧画布 Response VO */
export interface AiDramaCanvasRespVO<T = any> {
  revision: number // 修订号：未保存过时为 0
  document?: T // 画布文档：节点、连线等；未保存过时为空
}

/** AI 短剧画布保存 Request VO */
export interface AiDramaCanvasSaveReqVO<T = any> {
  projectId: number // 项目编号
  revision: number // 读取时的修订号：与当前不一致时拒绝保存
  document: T // 画布文档
}

/** AI 短剧 3D 导演工程 Response VO */
export interface AiDramaDirectorRespVO<T = any> {
  revision: number // 修订号：未保存过时为 0
  document?: T // 导演工程文档：场景对象、相机、时间轴等；未保存过时为空
}

/** AI 短剧 3D 导演工程保存 Request VO */
export interface AiDramaDirectorSaveReqVO<T = any> {
  projectId: number // 项目编号
  nodeId: string // 画布预演节点编号
  revision: number // 读取时的修订号：与当前不一致时拒绝保存
  document: T // 导演工程文档
}

/** 查询【我的】项目的画布：未保存过时，修订号为 0、文档为空 */
export function getDramaCanvas<T = any>(projectId: number) {
  return http.get<AiDramaCanvasRespVO<T>>(`/ai1/drama/canvas/get?projectId=${projectId}`)
}

/** 保存【我的】项目的画布：修订号与当前不一致时拒绝；返回新的修订号 */
export function saveDramaCanvas<T = any>(data: AiDramaCanvasSaveReqVO<T>) {
  return http.put<number>('/ai1/drama/canvas/save', data)
}

/** 查询【我的】项目的 3D 导演工程：未保存过时，修订号为 0、文档为空 */
export function getDramaDirector<T = any>(projectId: number, nodeId: string) {
  return http.get<AiDramaDirectorRespVO<T>>(`/ai1/drama/canvas/get-director?projectId=${projectId}&nodeId=${encodeURIComponent(nodeId)}`)
}

/** 保存【我的】项目的 3D 导演工程：修订号与当前不一致时拒绝；返回新的修订号 */
export function saveDramaDirector<T = any>(data: AiDramaDirectorSaveReqVO<T>) {
  return http.put<number>('/ai1/drama/canvas/save-director', data)
}

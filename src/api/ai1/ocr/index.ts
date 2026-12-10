import type { AiModelRespVO } from '@/api/ai1/model/model'
import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 文字识别分页 Request VO */
export interface AiOcrPageReqVO extends PageParam {
  userId?: number // 用户编号
  platform?: string // 平台，参见 AiPlatformEnum 枚举
  status?: number // 识别状态，参见 AiOcrStatusEnum 枚举
  fileName?: string // 图片文件名，模糊匹配
  createTime?: string[] // 创建时间
}

/** AI 文字识别 Request VO */
export interface AiOcrRecognizeReqVO {
  modelId: number // 模型编号
  fileUrl: string // 图片文件地址，先上传到文件服务
}

/** AI 文字识别 Response VO */
export interface AiOcrRespVO {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称（仅管理端）
  modelId: number // 模型编号
  modelName?: string // 模型名字
  platform: string // 平台，参见 AiPlatformEnum 枚举
  model?: string // 模型标识
  fileName: string // 图片文件名
  imageUrl: string // 图片地址
  status: number // 识别状态，参见 AiOcrStatusEnum 枚举
  originalText?: string | null // 识别出的原文
  errorMessage?: string // 失败原因
  duration?: number // 识别耗时，单位：毫秒
  createTime: string // 创建时间
  updateTime: string // 更新时间
}

const RECOGNIZE_TIMEOUT = 2 * 60 * 1000 // 同步识别，超时时间放宽到 2 分钟

/** 查询可用的文字识别模型列表：不返回密钥 */
export function getOcrModelList() {
  return http.get<AiModelRespVO[]>('/ai1/ocr/model-list')
}

/** 识别图片中的文字：图片先上传到文件服务，同步返回识别记录，成功、失败都会新增一条记录 */
export function recognizeOcr(data: AiOcrRecognizeReqVO) {
  return http.post<AiOcrRespVO>('/ai1/ocr/recognize', data, undefined, undefined, { timeout: RECOGNIZE_TIMEOUT })
}

/** 查询【我的】识别记录分页 */
export function getOcrMyPage(params: PageParam) {
  return http.get<PageResult<AiOcrRespVO>>('/ai1/ocr/my-page', params)
}

/** 查询【我的】识别记录 */
export function getOcrMy(id: number) {
  return http.get<AiOcrRespVO>(`/ai1/ocr/get-my?id=${id}`)
}

/** 删除【我的】识别记录 */
export function deleteOcrMy(id: number) {
  return http.delete<boolean>(`/ai1/ocr/delete-my?id=${id}`)
}

/** 查询识别记录分页 */
export function getOcrPage(params: AiOcrPageReqVO) {
  return http.get<PageResult<AiOcrRespVO>>('/ai1/ocr/page', params)
}

/** 查询识别记录：不存在时返回空 */
export function getOcr(id: number) {
  return http.get<AiOcrRespVO | null>(`/ai1/ocr/get?id=${id}`)
}

/** 删除识别记录 */
export function deleteOcr(id: number) {
  return http.delete<boolean>(`/ai1/ocr/delete?id=${id}`)
}

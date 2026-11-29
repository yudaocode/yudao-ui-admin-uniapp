import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 语音 */
export interface Speech {
  id: number // 编号
  userId: number // 用户编号
  userNickname?: string // 用户昵称（仅管理端）
  modelId: number // 模型编号
  platform: string // 平台
  model: string // 模型标识
  inputText: string // 朗读文本
  voice: string // 音色
  format: string // 音频格式
  speed?: number // 语速，为空时为 1
  status: number // 状态，参见 AiSpeechStatusEnum
  audioUrl?: string // 音频地址
  audioSize?: number // 音频大小（字节）
  errorMessage?: string // 失败原因
  createTime: string // 创建时间
  finishTime?: string // 完成时间
}

/** AI 语音生成请求 */
export interface SpeechGenerateReq {
  modelId: number // 模型编号
  inputText: string // 朗读文本
  voice: string // 音色
  format: string // 音频格式
  speed?: number // 语速，不传时为 1
}

/** 生成语音：返回语音编号，生成结果通过轮询获取 */
export function generateSpeech(data: SpeechGenerateReq) {
  return http.post<number>('/ai1/speech/generate', data)
}

/** 获得【我的】语音分页 */
export function getSpeechMyPage(params: PageParam) {
  return http.get<PageResult<Speech>>('/ai1/speech/my-page', params)
}

/** 获得【我的】语音：生成中时后端会同步一次结果 */
export function getSpeechMy(id: number) {
  return http.get<Speech>(`/ai1/speech/get-my?id=${id}`)
}

/** 删除【我的】语音 */
export function deleteSpeechMy(id: number) {
  return http.delete<boolean>(`/ai1/speech/delete-my?id=${id}`)
}

// ================ 语音管理 ================

/** 获得语音分页 */
export function getSpeechPage(params: PageParam) {
  return http.get<PageResult<Speech>>('/ai1/speech/page', params)
}

/** 获得语音：不存在时返回空 */
export function getSpeech(id: number) {
  return http.get<Speech | null>(`/ai1/speech/get?id=${id}`)
}

/** 删除语音 */
export function deleteSpeech(id: number) {
  return http.delete<boolean>(`/ai1/speech/delete?id=${id}`)
}

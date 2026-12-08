import { http } from '@/http/http'

const baseUrl = '/mp/message-template'

/** 管理后台 - 公众号模版消息列表 Request VO */
export interface MpMessageTemplateListReqVO {
  accountId: number // 公众号账号的编号
}

/** 管理后台 - 公众号模版消息 Response VO */
export interface MpMessageTemplateRespVO {
  id: number // 模版主键
  accountId: number // 公众号账号的编号
  appId: string // appId
  templateId: string // 公众号模板ID
  title: string // 标题
  content: string // 模板内容
  example?: string // 模板示例
  primaryIndustry?: string // 模板所属行业的一级行业
  deputyIndustry?: string // 模板所属行业的二级行业
  createTime: Date // 创建时间
}

/** 管理后台 - 公众号消息模版发送 Request VO */
export interface MpMessageTemplateSendReqVO {
  id: number // 模版主键
  userId: number // 公众号粉丝的编号
  url?: string // 模板跳转链接
  miniprogram?: string // 跳转小程序时填写
  data?: Record<string, string> // 模板内容
}

/** 获取消息模板列表 */
export function getMessageTemplateList(params: MpMessageTemplateListReqVO) {
  return http.get<MpMessageTemplateRespVO[]>(`${baseUrl}/list`, params)
}

/** 获取消息模板详情 */
export function getMessageTemplate(id: number) {
  return http.get<MpMessageTemplateRespVO>(`${baseUrl}/get?id=${id}`)
}

/** 删除消息模板 */
export function deleteMessageTemplate(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete?id=${id}`)
}

/** 同步公众号模板 */
export function syncMessageTemplate(accountId: number) {
  return http.post<boolean>(`${baseUrl}/sync?accountId=${accountId}`)
}

/** 发送消息模板 */
export function sendMessageTemplate(data: MpMessageTemplateSendReqVO) {
  return http.post<boolean>(`${baseUrl}/send`, data)
}

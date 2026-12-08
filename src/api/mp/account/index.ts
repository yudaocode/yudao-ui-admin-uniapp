import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const baseUrl = '/mp/account'

/** 管理后台 - 公众号账号分页 Request VO */
export interface MpAccountPageReqVO extends PageParam {
  name?: string // 公众号名称，模糊匹配
  account?: string // 公众号账号，模糊匹配
  appId?: string // 公众号 appId，模糊匹配
}

/** 管理后台 - 公众号账号创建 Request VO */
export interface MpAccountCreateReqVO {
  name: string // 公众号名称
  account: string // 公众号微信号
  appId: string // 公众号 appId
  appSecret: string // 公众号密钥
  token: string // 公众号 token
  aesKey?: string // 加密密钥
  remark?: string // 备注
}

/** 管理后台 - 公众号账号更新 Request VO */
export interface MpAccountUpdateReqVO extends MpAccountCreateReqVO {
  id: number // 编号
}

/** 管理后台 - 公众号账号 Response VO */
export interface MpAccountRespVO {
  name: string // 公众号名称
  account: string // 公众号微信号
  appId: string // 公众号 appId
  appSecret: string // 公众号密钥
  token: string // 公众号 token
  aesKey?: string // 加密密钥
  remark?: string // 备注
  id: number // 编号
  qrCodeUrl?: string // 二维码图片URL
  createTime: Date // 创建时间
}

/** 管理后台 - 公众号账号精简信息 Response VO */
export interface MpAccountSimpleRespVO {
  id: number // 编号
  name: string // 公众号名称
}

/** 创建公众号账号 */
export function createAccount(data: MpAccountCreateReqVO) {
  return http.post<number>(`${baseUrl}/create`, data)
}

/** 更新公众号账号 */
export function updateAccount(data: MpAccountUpdateReqVO) {
  return http.put<boolean>(`${baseUrl}/update`, data)
}

/** 删除公众号账号 */
export function deleteAccount(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete?id=${id}`)
}

/** 获取公众号账号详情 */
export function getAccount(id: number) {
  return http.get<MpAccountRespVO>(`${baseUrl}/get?id=${id}`)
}

/** 获取公众号账号分页 */
export function getAccountPage(params: MpAccountPageReqVO) {
  return http.get<PageResult<MpAccountRespVO>>(`${baseUrl}/page`, params)
}

/** 获取公众号账号精简列表 */
export function getSimpleAccountList() {
  return http.get<MpAccountSimpleRespVO[]>(`${baseUrl}/list-all-simple`)
}

/** 生成公众号二维码 */
export function generateAccountQrCode(id: number) {
  return http.put<boolean>(`${baseUrl}/generate-qr-code?id=${id}`)
}

/** 清空公众号 API 配额 */
export function clearAccountQuota(id: number) {
  return http.put<boolean>(`${baseUrl}/clear-quota?id=${id}`)
}

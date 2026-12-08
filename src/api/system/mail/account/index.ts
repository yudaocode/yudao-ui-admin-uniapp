import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 邮箱账号分页 Request VO */
export interface MailAccountPageReqVO extends PageParam {
  mail?: string // 邮箱
  username?: string // 用户名
}

/** 邮箱账号创建/修改 Request VO */
export interface MailAccountSaveReqVO {
  id?: number // 编号
  mail: string // 邮箱
  username: string // 用户名
  password: string // 密码
  host: string // SMTP 服务器域名
  port: number // SMTP 服务器端口
  sslEnable: boolean // 是否开启 ssl
  starttlsEnable: boolean // 是否开启 starttls
  timeout: number // SMTP 读取超时，单位：毫秒，0 表示不限制
}

/** 邮箱账号 Response VO */
export interface MailAccountRespVO {
  id: number // 编号
  mail: string // 邮箱
  username: string // 用户名
  password: string // 密码
  host: string // SMTP 服务器域名
  port: number // SMTP 服务器端口
  sslEnable: boolean // 是否开启 ssl
  starttlsEnable: boolean // 是否开启 starttls
  timeout: number // SMTP 读取超时，单位：毫秒，0 表示不限制
  createTime: string // 创建时间
}

/** 邮箱账号的精简 Response VO */
export interface MailAccountSimpleRespVO {
  id: number // 邮箱编号
  mail: string // 邮箱
}

/** 获取邮箱账号分页列表 */
export function getMailAccountPage(params: MailAccountPageReqVO) {
  return http.get<PageResult<MailAccountRespVO>>('/system/mail-account/page', params)
}

/** 获取邮箱账号（精简）列表 */
export function getSimpleMailAccountList() {
  return http.get<MailAccountSimpleRespVO[]>('/system/mail-account/simple-list')
}

/** 获取邮箱账号详情 */
export function getMailAccount(id: number) {
  return http.get<MailAccountRespVO>(`/system/mail-account/get?id=${id}`)
}

/** 创建邮箱账号 */
export function createMailAccount(data: MailAccountSaveReqVO) {
  return http.post<number>('/system/mail-account/create', data)
}

/** 更新邮箱账号 */
export function updateMailAccount(data: MailAccountSaveReqVO) {
  return http.put<boolean>('/system/mail-account/update', data)
}

/** 删除邮箱账号 */
export function deleteMailAccount(id: number) {
  return http.delete<boolean>(`/system/mail-account/delete?id=${id}`)
}

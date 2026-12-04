import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 分享记录：任何接口都不返回分享码，只返回 passwordEnabled */
export interface AjShare {
  id?: number
  code: string // 分享编码
  validDays: number // 有效天数：0 永久，见 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
  expireTime?: Date // 过期时间：永久有效时为空
  url: string // 管理后台内的路径
  reportCode: string
  reportName: string
  reportType?: string // 报表类型：打印模板为 print
  passwordEnabled: boolean // 是否设置了分享码
  createTime?: Date
  updateTime?: Date
}

/** 创建分享请求 */
export interface AjShareCreateReq {
  reportCode: string
  validDays: number
  passwordEnabled: boolean
  password?: string // 自定义分享码：4 ~ 10 位字母或数字，不填时随机生成
}

/** 创建分享响应 */
export interface AjShareCreateResp {
  code: string // 分享编码
  url: string
  password?: string // 分享码：只在创建时返回一次
  expireTime?: Date
}

/** 创建分享：按报表类型校验 report:aj:{document|dashboard|print}:share 权限及报表可见范围 */
export function createShare(data: AjShareCreateReq) {
  return http.post<AjShareCreateResp>('/report/aj/share/create', data)
}

/** 获取分享分页列表 */
export function getSharePage(params: PageParam) {
  return http.get<PageResult<AjShare>>('/report/aj/share/page', params)
}

/** 分享延期：在原过期时间上顺延 1、7、30 天 */
export function delayShare(id: number, validDays: number) {
  return http.put<boolean>('/report/aj/share/delay', { id, validDays })
}

/** 删除分享 */
export function deleteShare(id: number) {
  return http.delete<boolean>(`/report/aj/share/delete?id=${id}`)
}

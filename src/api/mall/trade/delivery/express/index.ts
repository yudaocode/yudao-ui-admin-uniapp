import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 快递公司分页 Request VO */
export interface DeliveryExpressPageReqVO extends PageParam {
  code?: string // 快递公司编码
  name?: string // 快递公司名称
  status?: number // 状态（0正常 1停用）
  createTime?: string[] // 创建时间
}

/** 快递公司 Response VO */
export interface DeliveryExpressRespVO {
  code: string // 快递公司编码
  name: string // 快递公司名称
  logo?: string // 快递公司logo
  sort: number // 排序
  status: number // 状态
  id: number // 编号
  createTime: string // 创建时间
}

/** 快递公司精简信息 Response VO */
export interface DeliveryExpressSimpleRespVO {
  id: number // 编号
  name: string // 快递公司名称
}

/** 快递公司创建 Request VO */
export interface DeliveryExpressCreateReqVO {
  code: string // 快递公司编码
  name: string // 快递公司名称
  logo?: string // 快递公司logo
  sort: number // 排序
  status: number // 状态
}

/** 快递公司更新 Request VO */
export interface DeliveryExpressUpdateReqVO {
  code: string // 快递公司编码
  name: string // 快递公司名称
  logo?: string // 快递公司logo
  sort: number // 排序
  status: number // 状态
  id: number // 编号
}

/** 获得快递公司分页 */
export function getDeliveryExpressPage(params: DeliveryExpressPageReqVO) {
  return http.get<PageResult<DeliveryExpressRespVO>>('/trade/delivery/express/page', params)
}

/** 获得快递公司 */
export function getDeliveryExpress(id: number) {
  return http.get<DeliveryExpressRespVO>(`/trade/delivery/express/get?id=${id}`)
}

/** 获取快递公司精简信息列表 */
export function getSimpleDeliveryExpressList() {
  return http.get<DeliveryExpressSimpleRespVO[]>('/trade/delivery/express/list-all-simple')
}

/** 创建快递公司 */
export function createDeliveryExpress(data: DeliveryExpressCreateReqVO) {
  return http.post<number>('/trade/delivery/express/create', data)
}

/** 更新快递公司 */
export function updateDeliveryExpress(data: DeliveryExpressUpdateReqVO) {
  return http.put<boolean>('/trade/delivery/express/update', data)
}

/** 删除快递公司 */
export function deleteDeliveryExpress(id: number) {
  return http.delete<boolean>(`/trade/delivery/express/delete?id=${id}`)
}

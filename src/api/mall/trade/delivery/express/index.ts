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
  createTime: Date // 创建时间
}

/** 快递公司精简信息 Response VO */
export interface DeliveryExpressSimpleRespVO {
  id: number // 编号
  name: string // 快递公司名称
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 快递公司创建/修改 Request VO */
export interface DeliveryExpressSaveReqVO {
  id?: number // 编号
  code: string // 快递公司编码
  name: string // 快递公司名称
  logo?: string // 快递公司logo
  sort: number // 排序
  status: number // 状态
}

/** 查询快递公司分页 */
export function getDeliveryExpressPage(params: DeliveryExpressPageReqVO) {
  return http.get<PageResult<DeliveryExpressRespVO>>('/trade/delivery/express/page', params)
}

/** 查询快递公司 */
export function getDeliveryExpress(id: number) {
  return http.get<DeliveryExpressRespVO | null>(`/trade/delivery/express/get?id=${id}`)
}

/** 查询快递公司精简列表 */
export function getSimpleDeliveryExpressList(status?: number) {
  return http.get<DeliveryExpressSimpleRespVO[]>('/trade/delivery/express/simple-list', { status })
}

/** 新增快递公司 */
export function createDeliveryExpress(data: DeliveryExpressSaveReqVO) {
  return http.post<number>('/trade/delivery/express/create', data)
}

/** 更新快递公司 */
export function updateDeliveryExpress(data: DeliveryExpressSaveReqVO) {
  return http.put<boolean>('/trade/delivery/express/update', data)
}

/** 删除快递公司 */
export function deleteDeliveryExpress(id: number) {
  return http.delete<boolean>(`/trade/delivery/express/delete?id=${id}`)
}

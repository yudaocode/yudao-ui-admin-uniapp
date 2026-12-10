import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 转移单分页 Request VO */
export interface MesWmTransferPageReqVO extends PageParam {
  code?: string // 转移单编号
  name?: string // 转移单名称
  type?: number // 转移单类型
  status?: number // 单据状态
}

/** MES 转移单 Save Request VO */
export interface MesWmTransferSaveReqVO {
  id?: number // 编号
  code: string // 转移单编号
  name: string // 转移单名称
  type: number // 转移单类型
  deliveryFlag: boolean // 是否配送
  recipientName?: string // 收货人
  recipientTelephone?: string // 联系方式
  destinationAddress?: string // 目的地
  carrier?: string // 承运商
  shippingNumber?: string // 运输单号
  transferDate: string | number | Date // 转移日期
  remark?: string // 备注
}

/** MES 转移单 Response VO */
export interface MesWmTransferRespVO {
  id: number // 编号
  code?: string // 转移单编号
  name?: string // 转移单名称
  type?: number // 转移单类型
  deliveryFlag?: boolean // 是否配送
  recipientName?: string // 收货人
  recipientTelephone?: string // 联系方式
  destinationAddress?: string // 目的地
  carrier?: string // 承运商
  shippingNumber?: string // 运输单号
  confirmFlag?: boolean // 是否已确认
  transferDate?: string | number | Date // 转移日期
  status?: number // 单据状态
  remark?: string // 备注
}

/** 查询转移单分页 */
export function getTransferPage(params: MesWmTransferPageReqVO) {
  return http.get<PageResult<MesWmTransferRespVO>>('/mes/wm/transfer/page', params)
}

/** 查询转移单 */
export function getTransfer(id: number) {
  return http.get<MesWmTransferRespVO>(`/mes/wm/transfer/get?id=${id}`)
}

/** 新增转移单 */
export function createTransfer(data: MesWmTransferSaveReqVO) {
  return http.post<number>('/mes/wm/transfer/create', data)
}

/** 更新转移单 */
export function updateTransfer(data: MesWmTransferSaveReqVO) {
  return http.put<boolean>('/mes/wm/transfer/update', data)
}

/** 删除转移单 */
export function deleteTransfer(id: number) {
  return http.delete<boolean>(`/mes/wm/transfer/delete?id=${id}`)
}

/** 提交转移单 */
export function submitTransfer(id: number) {
  return http.put<boolean>(`/mes/wm/transfer/submit?id=${id}`)
}

/** 确认转移单 */
export function confirmTransfer(id: number) {
  return http.put<boolean>(`/mes/wm/transfer/confirm?id=${id}`)
}

/** 执行上架 */
export function stockTransfer(id: number) {
  return http.put<boolean>(`/mes/wm/transfer/stock?id=${id}`)
}

/** 完成转移单 */
export function finishTransfer(id: number) {
  return http.put<boolean>(`/mes/wm/transfer/finish?id=${id}`)
}

/** 取消转移单 */
export function cancelTransfer(id: number) {
  return http.put<boolean>(`/mes/wm/transfer/cancel?id=${id}`)
}

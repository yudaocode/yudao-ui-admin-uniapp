import type { PageParam, PageResult } from '@/http/types'
import type { WmsReceiptOrderDetailRespVO } from '@/api/wms/order/receipt/detail'
import { http } from '@/http/http'

/** WMS 入库单分页 Request VO */
export interface WmsReceiptOrderPageReqVO extends PageParam {
  no?: string // 入库单号
  status?: number // 单据状态，参见 WmsOrderStatusEnum 枚举
  warehouseId?: number // 仓库编号
  merchantId?: number // 供应商编号
  orderTime?: string[] // 单据日期
  totalQuantityMin?: number // 最小数量
  totalQuantityMax?: number // 最大数量
  totalPriceMin?: number // 最小总金额
  totalPriceMax?: number // 最大总金额
  type?: number // 入库类型，参见 WmsReceiptOrderTypeEnum 枚举
  bizOrderNo?: string // 业务单号
  creator?: string // 创建用户
  updater?: string // 更新用户
  createTime?: string[] // 创建时间
  updateTime?: string[] // 更新时间
}

/** WMS 入库单明细保存 Request VO */
export interface WmsReceiptOrderDetailSaveReqVO {
  id?: number // 编号
  skuId: number // SKU 编号
  quantity: number // 入库数量
  price?: number // 单价
  totalPrice?: number // 行金额
}

/** WMS 入库单保存 Request VO */
export interface WmsReceiptOrderSaveReqVO {
  id?: number // 编号
  no: string // 入库单号
  type: number // 入库类型，参见 WmsReceiptOrderTypeEnum 枚举
  orderTime: string | number | Date // 单据日期
  bizOrderNo?: string // 业务单号
  merchantId?: number // 供应商编号
  remark?: string // 备注
  warehouseId: number // 仓库编号
  details?: WmsReceiptOrderDetailSaveReqVO[] // 入库明细
}

/** WMS 入库单 Response VO */
export interface WmsReceiptOrderRespVO {
  id: number // 编号
  no: string // 入库单号
  type: number // 入库类型
  orderTime: string | number | Date // 单据日期
  status: number // 入库状态
  bizOrderNo?: string // 业务单号
  merchantId?: number // 供应商编号
  merchantName?: string // 供应商名称
  remark?: string // 备注
  warehouseId: number // 仓库编号
  warehouseName?: string // 仓库名称
  totalQuantity: number // 入库数量
  totalPrice?: number // 总金额
  details?: WmsReceiptOrderDetailRespVO[] // 入库明细
  createTime: Date // 创建时间
  creator?: string // 创建者
  creatorName?: string // 创建者名称
  updateTime: Date // 更新时间
  updater?: string // 更新者
  updaterName?: string // 更新者名称
}

/** 查询入库单分页 */
export function getReceiptOrderPage(params: WmsReceiptOrderPageReqVO) {
  return http.get<PageResult<WmsReceiptOrderRespVO>>('/wms/receipt-order/page', params)
}

/** 查询入库单详情 */
export function getReceiptOrder(id: number) {
  return http.get<WmsReceiptOrderRespVO>(`/wms/receipt-order/get?id=${id}`)
}

/** 查询入库单明细 */
export function getReceiptOrderDetailListByOrderId(orderId: number) {
  return http.get<WmsReceiptOrderDetailRespVO[]>(`/wms/receipt-order-detail/list-by-order-id?orderId=${orderId}`)
}

/** 新增入库单 */
export function createReceiptOrder(data: WmsReceiptOrderSaveReqVO) {
  return http.post<number>('/wms/receipt-order/create', data)
}

/** 修改入库单 */
export function updateReceiptOrder(data: WmsReceiptOrderSaveReqVO) {
  return http.put<boolean>('/wms/receipt-order/update', data)
}

/** 完成入库 */
export function completeReceiptOrder(id: number) {
  return http.put<boolean>(`/wms/receipt-order/complete?id=${id}`)
}

/** 作废入库单 */
export function cancelReceiptOrder(id: number) {
  return http.put<boolean>(`/wms/receipt-order/cancel?id=${id}`)
}

/** 删除入库单 */
export function deleteReceiptOrder(id: number) {
  return http.delete<boolean>(`/wms/receipt-order/delete?id=${id}`)
}

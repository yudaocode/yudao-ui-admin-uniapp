import type { PageResult } from '@/http/types'
import type { TradeOrderPageItemRespVO, TradeOrderPageReqVO } from '@/api/mall/trade/order'
import { http } from '@/http/http'

/** 获得交易订单分页 */
export function getOrderPage(params: TradeOrderPageReqVO) {
  return http.get<PageResult<TradeOrderPageItemRespVO>>('/trade/order/page', {
    ...params,
    deliveryType: params.deliveryType ?? 2,
  })
}

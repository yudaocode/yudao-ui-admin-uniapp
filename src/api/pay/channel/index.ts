import { http } from '@/http/http'

/** 支付渠道创建 Request VO */
export interface PayChannelCreateReqVO {
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  feeRate: number // 渠道费率，单位：百分比
  appId: number // 应用编号
  code: string // 渠道编码，参见 PayChannelEnum 枚举
  config: string // 渠道配置的 json 字符串
}

/** 支付渠道更新 Request VO */
export interface PayChannelUpdateReqVO {
  id: number // 渠道编号
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  feeRate: number // 渠道费率，单位：百分比
  appId: number // 应用编号
  config: string // 渠道配置的json字符串
}

/** 支付渠道 Response VO */
export interface PayChannelRespVO {
  id: number // 渠道编号
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  feeRate: number // 渠道费率，单位：百分比
  appId: number // 应用编号
  code: string // 渠道编码，参见 PayChannelEnum 枚举
  config: string // 配置
  createTime: string // 创建时间
}

/** 查询指定应用的支付渠道列表 */
export function getChannelList(appId: number) {
  return http.get<PayChannelRespVO[]>('/pay/channel/list', { appId })
}

/** 查询支付渠道 */
export function getChannel(appId: number, code: string) {
  return http.get<PayChannelRespVO>('/pay/channel/get', { appId, code })
}

/** 新增支付渠道 */
export function createChannel(data: PayChannelCreateReqVO) {
  return http.post<number>('/pay/channel/create', data)
}

/** 更新支付渠道 */
export function updateChannel(data: PayChannelUpdateReqVO) {
  return http.put<boolean>('/pay/channel/update', data)
}

/** 删除支付渠道 */
export function deleteChannel(id: number) {
  return http.delete<boolean>(`/pay/channel/delete?id=${id}`)
}

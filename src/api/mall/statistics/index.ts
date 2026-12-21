import type { PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 数据对照 Response VO */
export interface DataComparisonRespVO<T> {
  value: T // 当前数据
  reference: T // 参照数据
}

/** 交易订单统计 Response VO */
export interface TradeOrderSummaryRespVO {
  orderPayCount: number // 支付订单商品数
  orderPayPrice: number // 总支付金额
}

/** 交易订单数量 Response VO */
export interface TradeOrderCountRespVO {
  undelivered: number // 待发货
  pickUp: number // 待核销
  afterSaleApply: number // 退款中
  auditingWithdraw: number // 提现待审核
}

/** 会员数量统计 Response VO */
export interface MemberCountRespVO {
  visitUserCount: number // 用户访问量
  registerUserCount: number // 注册用户数量
}

/** 支付统计 Response VO */
export interface PaySummaryRespVO {
  rechargePrice: number // 充值金额，单位：分
}

/** 会员统计 Response VO */
export interface MemberSummaryRespVO {
  userCount: number // 会员数量
  rechargeUserCount: number // 充值会员数量
  rechargePrice: number // 充值金额，单位：分
  expensePrice: number // 支出金额，单位：分
}

/** 会员分析 Request VO */
export interface MemberAnalyseReqVO {
  times?: string[] // 时间范围
}

/** 会员分析 Response VO */
export interface MemberAnalyseRespVO {
  visitUserCount: number // 访客数量
  orderUserCount: number // 下单用户数量
  payUserCount: number // 成交用户数量
  atv: number // 客单价，单位：分
  comparison: DataComparisonRespVO<MemberAnalyseDataRespVO> // 对照数据
}

/** 会员分析数据 Response VO */
export interface MemberAnalyseDataRespVO {
  registerUserCount: number // 会员数量
  visitUserCount: number // 活跃用户数量
  rechargeUserCount: number // 充值会员数量
}

/** 会员地区统计 Response VO */
export interface MemberAreaStatisticsRespVO {
  areaId: number // 省份编号
  areaName: string // 省份名称
  userCount: number // 会员数量
  orderCreateUserCount: number // 下单的会员数量
  orderPayUserCount: number // 支付订单的会员数量
  orderPayPrice: number // 订单支付金额，单位：分
}

/** 会员性别统计 Response VO */
export interface MemberSexStatisticsRespVO {
  sex: number // 性别
  userCount: number // 会员数量
}

/** 会员终端统计 Response VO */
export interface MemberTerminalStatisticsRespVO {
  terminal: number // 终端
  userCount: number // 会员数量
}

/** 会员注册数量 Response VO */
export interface MemberRegisterCountRespVO {
  date: string // 日期
  count: number // 数量
}

/** 交易统计 Response VO */
export interface TradeSummaryRespVO {
  yesterdayOrderCount: number // 昨日订单数量
  yesterdayPayPrice: number // 昨日支付金额
  monthOrderCount: number // 本月订单数量
  monthPayPrice: number // 本月支付金额
}

/** 交易状况 Request VO */
export interface TradeTrendReqVO {
  times?: string[] // 时间范围
}

/** 交易状况统计 Response VO */
export interface TradeTrendSummaryRespVO {
  date: string // 日期
  turnoverPrice: number // 营业额
  orderPayPrice: number // 订单支付金额
  walletPayPrice: number // 余额支付金额
  afterSaleRefundPrice: number // 订单退款金额
  brokerageSettlementPrice: number // 支付佣金金额
  rechargePrice: number // 充值金额
  expensePrice: number // 支出金额
}

/** 交易订单量趋势统计 Request VO */
export interface TradeOrderTrendReqVO {
  type: number // 日期范围类型
  beginTime?: string // 起始时间
  endTime?: string // 截止时间
}

/** 订单量趋势统计 Response VO */
export interface TradeOrderTrendRespVO {
  date: string // 日期
  orderPayCount: number // 订单数量
  orderPayPrice: number // 订单支付金额
}

/** 商品统计分析 Request VO */
export interface ProductStatisticsReqVO {
  times?: string[] // 统计时间范围
}

/** 商品统计 Response VO */
export interface ProductStatisticsRespVO {
  id: number // 编号，主键自增
  time: string // 统计日期
  spuId: number // 商品SPU编号
  name: string // 商品名称
  picUrl: string // 商品封面图
  browseCount: number // 浏览量
  browseUserCount: number // 访客量
  favoriteCount: number // 收藏数量
  cartCount: number // 加购数量
  orderCount: number // 下单件数
  orderPayCount: number // 支付件数
  orderPayPrice: number // 支付金额，单位：分
  afterSaleCount: number // 退款件数
  afterSaleRefundPrice: number // 退款金额，单位：分
  browseConvertPercent: number // 访客支付转化率（百分比）
}

/** 查询交易订单支付对照 */
export function getOrderComparison() {
  return http.get<DataComparisonRespVO<TradeOrderSummaryRespVO>>('/statistics/trade/order-comparison')
}

/** 查询交易订单数量 */
export function getOrderCount() {
  return http.get<TradeOrderCountRespVO>('/statistics/trade/order-count')
}

/** 查询会员数量对照 */
export function getUserCountComparison() {
  return http.get<DataComparisonRespVO<MemberCountRespVO>>('/statistics/member/user-count-comparison')
}

/** 查询充值金额 */
export function getWalletRechargePrice() {
  return http.get<PaySummaryRespVO>('/statistics/pay/summary')
}

/** 查询会员统计（实时统计） */
export function getMemberSummary() {
  return http.get<MemberSummaryRespVO>('/statistics/member/summary')
}

/** 查询会员分析数据 */
export function getMemberAnalyse(params: MemberAnalyseReqVO) {
  return http.get<MemberAnalyseRespVO>('/statistics/member/analyse', params)
}

/** 查询会员统计列表（按省份） */
export function getMemberAreaStatisticsList() {
  return http.get<MemberAreaStatisticsRespVO[]>('/statistics/member/area-statistics-list')
}

/** 查询会员统计列表（按性别） */
export function getMemberSexStatisticsList() {
  return http.get<MemberSexStatisticsRespVO[]>('/statistics/member/sex-statistics-list')
}

/** 查询会员统计列表（按终端） */
export function getMemberTerminalStatisticsList() {
  return http.get<MemberTerminalStatisticsRespVO[]>('/statistics/member/terminal-statistics-list')
}

/** 查询会员注册数量列表 */
export function getMemberRegisterCountList(params: MemberAnalyseReqVO) {
  return http.get<MemberRegisterCountRespVO[]>('/statistics/member/register-count-list', params)
}

/** 查询交易统计 */
export function getTradeSummaryComparison() {
  return http.get<DataComparisonRespVO<TradeSummaryRespVO>>('/statistics/trade/summary')
}

/** 查询交易状况统计 */
export function getTradeStatisticsAnalyse(params: TradeTrendReqVO) {
  return http.get<DataComparisonRespVO<TradeTrendSummaryRespVO>>('/statistics/trade/analyse', params)
}

/** 查询交易状况明细列表 */
export function getTradeStatisticsList(params: TradeTrendReqVO) {
  return http.get<TradeTrendSummaryRespVO[]>('/statistics/trade/list', params)
}

/** 查询订单量趋势统计 */
export function getOrderCountTrendComparison(params: TradeOrderTrendReqVO) {
  return http.get<DataComparisonRespVO<TradeOrderTrendRespVO>[]>('/statistics/trade/order-count-trend', params)
}

/** 查询商品统计分析 */
export function getProductStatisticsAnalyse(params: ProductStatisticsReqVO) {
  return http.get<DataComparisonRespVO<ProductStatisticsRespVO>>('/statistics/product/analyse', params)
}

/** 查询商品统计明细列表（日期维度） */
export function getProductStatisticsList(params: ProductStatisticsReqVO) {
  return http.get<ProductStatisticsRespVO[]>('/statistics/product/list', params)
}

/** 查询商品统计排行榜分页（商品维度） */
export function getProductStatisticsRankPage(params: Record<string, any>) {
  return http.get<PageResult<ProductStatisticsRespVO>>('/statistics/product/rank-page', params)
}

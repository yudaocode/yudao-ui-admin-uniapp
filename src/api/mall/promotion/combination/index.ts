import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 拼团活动分页 Request VO */
export interface CombinationActivityPageReqVO extends PageParam {
  name?: string // 拼团名称
  status?: number // 活动状态
}

/** 拼团活动的分页项 Response VO */
export interface CombinationActivityPageItemRespVO {
  name: string // 拼团名称
  spuId: number // 商品 SPU 编号
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限购数量
  startTime: string // 活动时间
  endTime: string // 活动时间
  userSize: number // 开团人数
  virtualGroup: boolean // 虚拟成团
  limitDuration: number // 限制时长（小时）
  id: number // 活动编号
  createTime: string // 创建时间
  status: number // 活动状态
  products: CombinationProductRespVO[] // 拼团商品
  spuName: string // 商品名称
  picUrl: string // 商品主图
  marketPrice: number // 商品市场价，单位：分
  groupCount: number // 开团组数
  groupSuccessCount: number // 成团组数
  recordCount: number // 购买次数
}

/** 拼团商品 Response VO */
export interface CombinationProductRespVO {
  spuId: number // 商品 spuId
  skuId: number // 商品 skuId
  combinationPrice: number // 拼团价格，单位分
  id: number // 编号
  createTime: string // 创建时间
}

/** 拼团活动 Response VO */
export interface CombinationActivityRespVO {
  name: string // 拼团名称
  spuId: number // 商品 SPU 编号
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限购数量
  startTime: string // 活动时间
  endTime: string // 活动时间
  virtualGroup: boolean // 虚拟成团
  limitDuration: number // 限制时长（小时）
  id: number // 活动编号
  createTime: string // 创建时间
  userSize: number // 开团人数
  products: CombinationProductRespVO[] // 拼团商品
  spuName: string // 商品 SPU 名字
  picUrl: string // 商品图片
  marketPrice: number // 商品市场价，单位：分
  combinationPrice: number // 拼团金额，单位：分
}

/** 拼团活动创建 Request VO */
export interface CombinationActivityCreateReqVO {
  name: string // 拼团名称
  spuId: number // 商品 SPU 编号
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限购数量
  startTime: string // 活动时间
  endTime: string // 活动时间
  userSize: number // 开团人数
  virtualGroup: boolean // 虚拟成团
  limitDuration: number // 限制时长（小时）
  products?: CombinationProductBaseVO[] // 拼团商品
}

/** CombinationProductBaseVO */
export interface CombinationProductBaseVO {
  spuId: number // 商品 spuId
  skuId: number // 商品 skuId
  combinationPrice: number // 拼团价格，单位分
}

/** 拼团活动更新 Request VO */
export interface CombinationActivityUpdateReqVO {
  name: string // 拼团名称
  spuId: number // 商品 SPU 编号
  totalLimitCount: number // 总限购数量
  singleLimitCount: number // 单次限购数量
  startTime: string // 活动时间
  endTime: string // 活动时间
  userSize: number // 开团人数
  virtualGroup: boolean // 虚拟成团
  limitDuration: number // 限制时长（小时）
  id: number // 活动编号
  products?: CombinationProductBaseVO[] // 拼团商品
}

/** 拼团记录分页 Request VO */
export interface CombinationRecordReqPageVO extends PageParam {
  status?: number // 活动状态
  headId?: number // 团长编号
  createTime?: string[] // 创建时间
}

/** 拼团记录的分页项 Response VO */
export interface CombinationRecordPageItemRespVO {
  id: number // 拼团记录编号
  activityId: number // 拼团活动编号
  headId: number // 团长编号
  userId: number // 用户编号
  nickname?: string // 用户昵称
  avatar: string // 用户头像
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  spuName: string // 商品名字
  picUrl: string // 商品图片
  expireTime: string // 过期时间
  userSize: number // 可参团人数
  userCount: number // 已参团人数
  status: number // 拼团状态
  virtualGroup: boolean // 是否虚拟成团
  startTime: string // 开始时间 (订单付款后开始的时间)
  endTime: string // 结束时间（成团时间/失败时间）
  headNickname?: string // 团长昵称
  activity?: CombinationActivityRespVO
}

/** 拼团记录信息统计 Response VO */
export interface CombinationRecordSummaryVO {
  userCount: number // 所有拼团记录
  successCount: number // 成团记录
  virtualGroupCount: number // 虚拟成团记录
}

/** 获得拼团活动分页 */
export function getCombinationActivityPage(params: CombinationActivityPageReqVO) {
  return http.get<PageResult<CombinationActivityPageItemRespVO>>('/promotion/combination-activity/page', params)
}

/** 获得拼团活动 */
export function getCombinationActivity(id: number) {
  return http.get<CombinationActivityRespVO>(`/promotion/combination-activity/get?id=${id}`)
}

/** 创建拼团活动 */
export function createCombinationActivity(data: CombinationActivityCreateReqVO) {
  return http.post<number>('/promotion/combination-activity/create', data)
}

/** 更新拼团活动 */
export function updateCombinationActivity(data: CombinationActivityUpdateReqVO) {
  return http.put<boolean>('/promotion/combination-activity/update', data)
}

/** 关闭拼团活动 */
export function closeCombinationActivity(id: number) {
  return http.put<boolean>(`/promotion/combination-activity/close?id=${id}`)
}

/** 删除拼团活动 */
export function deleteCombinationActivity(id: number) {
  return http.delete<boolean>(`/promotion/combination-activity/delete?id=${id}`)
}

/** 获得拼团活动列表，基于活动编号数组 */
export function getCombinationActivityListByIds(ids: number[]) {
  return http.get<CombinationActivityRespVO[]>(`/promotion/combination-activity/list-by-ids?ids=${ids.join(',')}`)
}

/** 获得拼团记录分页 */
export function getCombinationRecordPage(params: CombinationRecordReqPageVO) {
  return http.get<PageResult<CombinationRecordPageItemRespVO>>('/promotion/combination-record/page', params)
}

/** 获得拼团记录的概要信息 */
export function getCombinationRecordSummary() {
  return http.get<CombinationRecordSummaryVO>('/promotion/combination-record/get-summary')
}

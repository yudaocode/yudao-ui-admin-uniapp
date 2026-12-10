import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 砍价活动分页 Request VO */
export interface BargainActivityPageReqVO extends PageParam {
  name?: string // 砍价名称
  status?: number // 活动状态
}

/** 砍价活动的分页项 Response VO */
export interface BargainActivityPageItemRespVO {
  name: string // 砍价活动名称
  spuId?: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
  totalLimitCount: number // 总限购数量
  startTime: string // 活动开始时间
  endTime: string // 活动结束时间
  helpMaxCount: number // 最大助力次数
  bargainCount: number // 最大帮砍次数
  randomMinPrice: number // 用户每次砍价的最小金额
  randomMaxPrice: number // 用户每次砍价的最大金额
  id: number // 活动编号
  spuName: string // 商品名称
  picUrl: string // 商品主图
  status: number // 活动状态
  totalStock: number // 活动总库存
  createTime: string // 创建时间
  recordUserCount: number // 总砍价的用户数量
  recordSuccessUserCount: number // 成功砍价的用户数量
  helpUserCount: number // 帮助砍价的用户数量
}

/** 砍价活动 Response VO */
export interface BargainActivityRespVO {
  name: string // 砍价活动名称
  spuId?: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
  totalLimitCount: number // 总限购数量
  startTime: string // 活动开始时间
  endTime: string // 活动结束时间
  helpMaxCount: number // 最大助力次数
  bargainCount: number // 最大帮砍次数
  randomMinPrice: number // 用户每次砍价的最小金额
  randomMaxPrice: number // 用户每次砍价的最大金额
  id: number // 活动编号
  status: number // 活动状态
  createTime: string // 创建时间
}

/** 砍价活动创建 Request VO */
export interface BargainActivityCreateReqVO {
  name: string // 砍价活动名称
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
  totalLimitCount: number // 总限购数量
  startTime: string // 活动开始时间
  endTime: string // 活动结束时间
  helpMaxCount: number // 最大助力次数
  bargainCount: number // 最大帮砍次数
  randomMinPrice: number // 用户每次砍价的最小金额
  randomMaxPrice: number // 用户每次砍价的最大金额
}

/** 砍价活动更新 Request VO */
export interface BargainActivityUpdateReqVO {
  name: string // 砍价活动名称
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
  totalLimitCount: number // 总限购数量
  startTime: string // 活动开始时间
  endTime: string // 活动结束时间
  helpMaxCount: number // 最大助力次数
  bargainCount: number // 最大帮砍次数
  randomMinPrice: number // 用户每次砍价的最小金额
  randomMaxPrice: number // 用户每次砍价的最大金额
  id: number // 活动编号
}

/** 砍价记录分页 Request VO */
export interface BargainRecordPageReqVO extends PageParam {
  status?: number // 砍价状态
  createTime?: string[] // 创建时间
}

/** 砍价记录的分页项 Response VO */
export interface BargainRecordPageItemRespVO {
  activityId: number // 砍价活动编号
  userId: number // 用户编号
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格，单位：分
  bargainPrice: number // 当前砍价，单位：分
  status: number // 砍价状态
  orderId?: number // 订单编号
  endTime: string // 结束时间
  id: number // 记录编号
  createTime: string // 创建时间
  helpCount: number // 帮砍次数
  nickname?: string // 用户昵称
  avatar: string // 用户头像
  activity?: BargainActivityRespVO
}

/** 砍价助力分页 Request VO */
export interface BargainHelpPageReqVO extends PageParam {
  recordId?: number // 砍价记录编号
}

/** 砍价助力 Response VO */
export interface BargainHelpRespVO {
  userId: number // 用户编号
  activityId: number // 砍价活动编号
  recordId: number // 砍价记录编号
  reducePrice: number // 减少砍价，单位：分
  id: number // 砍价助力编号
  createTime: string // 创建时间
  nickname?: string // 用户昵称
  avatar: string // 用户头像
}

/** 查询砍价活动分页 */
export function getBargainActivityPage(params: BargainActivityPageReqVO) {
  return http.get<PageResult<BargainActivityPageItemRespVO>>('/promotion/bargain-activity/page', params)
}

/** 查询砍价活动 */
export function getBargainActivity(id: number) {
  return http.get<BargainActivityRespVO>(`/promotion/bargain-activity/get?id=${id}`)
}

/** 新增砍价活动 */
export function createBargainActivity(data: BargainActivityCreateReqVO) {
  return http.post<number>('/promotion/bargain-activity/create', data)
}

/** 更新砍价活动 */
export function updateBargainActivity(data: BargainActivityUpdateReqVO) {
  return http.put<boolean>('/promotion/bargain-activity/update', data)
}

/** 关闭砍价活动 */
export function closeBargainActivity(id: number) {
  return http.put<boolean>(`/promotion/bargain-activity/close?id=${id}`)
}

/** 删除砍价活动 */
export function deleteBargainActivity(id: number) {
  return http.delete<boolean>(`/promotion/bargain-activity/delete?id=${id}`)
}

/** 查询砍价记录分页 */
export function getBargainRecordPage(params: BargainRecordPageReqVO) {
  return http.get<PageResult<BargainRecordPageItemRespVO>>('/promotion/bargain-record/page', params)
}

/** 查询砍价助力分页 */
export function getBargainHelpPage(params: BargainHelpPageReqVO) {
  return http.get<PageResult<BargainHelpRespVO>>('/promotion/bargain-help/page', params)
}

import { http } from '@/http/http'

/** 排行榜统计 Request VO */
export interface CrmStatisticsRankReqVO {
  deptId?: number // 部门 id
  userIds?: number[] // 负责人用户 id 集合
  times?: string[] // 时间范围
}

/** 排行榜统计 Response VO */
export interface CrmStatisticsRankRespVO {
  ownerUserId: number // 负责人编号
  nickname: string // 姓名
  deptName: string // 部门名称
  count: number // 数量
}

/** 查询合同金额排行榜 */
export function getContractPriceRank(params: CrmStatisticsRankReqVO) {
  return http.get<CrmStatisticsRankRespVO[]>('/crm/statistics-rank/get-contract-price-rank', params)
}

/** 查询回款金额排行榜 */
export function getReceivablePriceRank(params: CrmStatisticsRankReqVO) {
  return http.get<CrmStatisticsRankRespVO[]>('/crm/statistics-rank/get-receivable-price-rank', params)
}

/** 查询签约合同数量排行榜 */
export function getContractCountRank(params: CrmStatisticsRankReqVO) {
  return http.get<CrmStatisticsRankRespVO[]>('/crm/statistics-rank/get-contract-count-rank', params)
}

/** 查询产品销量排行榜 */
export function getProductSalesRank(params: CrmStatisticsRankReqVO) {
  return http.get<CrmStatisticsRankRespVO[]>('/crm/statistics-rank/get-product-sales-rank', params)
}

/** 查询新增客户数排行榜 */
export function getCustomerCountRank(params: CrmStatisticsRankReqVO) {
  return http.get<CrmStatisticsRankRespVO[]>('/crm/statistics-rank/get-customer-count-rank', params)
}

/** 查询新增联系人数排行榜 */
export function getContactsCountRank(params: CrmStatisticsRankReqVO) {
  return http.get<CrmStatisticsRankRespVO[]>('/crm/statistics-rank/get-contacts-count-rank', params)
}

/** 查询跟进次数排行榜 */
export function getFollowCountRank(params: CrmStatisticsRankReqVO) {
  return http.get<CrmStatisticsRankRespVO[]>('/crm/statistics-rank/get-follow-count-rank', params)
}

/** 查询跟进客户数排行榜 */
export function getFollowCustomerCountRank(params: CrmStatisticsRankReqVO) {
  return http.get<CrmStatisticsRankRespVO[]>('/crm/statistics-rank/get-follow-customer-count-rank', params)
}

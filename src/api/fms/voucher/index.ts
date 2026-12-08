import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** FMS 凭证分录辅助核算项目 Response VO */
export interface FmsVoucherEntryAuxiliaryItemRespVO {
  type: number // 辅助核算类型
  typeId: number // 辅助核算类别编号
  itemId: number // 辅助核算项目编号
  name: string // 辅助核算项目名称
}

/** FMS 凭证分录 Response VO */
export interface FmsVoucherEntryRespVO {
  id: number // 分录编号
  digest: string // 摘要内容
  subjectId: number // 科目编号
  subjectCode: string // 科目编码
  subjectName: string // 科目名称
  quantity?: number // 数量
  unitPrice?: number // 单价
  debitAmount: number // 借方金额
  creditAmount: number // 贷方金额
  sort: number // 显示顺序
  assistCombinationId?: number // 辅助核算组合编号
  auxiliaries: FmsVoucherEntryAuxiliaryItemRespVO[] // 辅助核算项目数组
}

/** FMS 凭证 Response VO */
export interface FmsVoucherRespVO {
  id: number // 凭证编号
  accountSetId: number // 账套编号
  voucherWordId: number // 凭证字编号
  voucherWordName: string // 凭证字
  voucherNumber: number // 凭证号
  voucherTime: number // 凭证日期
  attachmentUrls: string[] // 附件地址数组
  attachmentCount: number // 附件数
  debitAmount: number // 借方金额
  creditAmount: number // 贷方金额
  total: number // 合计金额
  status: number // 审核状态
  closingGenerated: boolean // 是否为结账生成凭证
  creatorUserId?: number // 制单人后台用户编号
  creatorUserName?: string // 制单人名称
  reviewerUserId?: number // 审核人后台用户编号
  reviewerUserName?: string // 审核人名称
  createTime: number // 创建时间
  entries: FmsVoucherEntryRespVO[] // 凭证分录数组
}

/** FMS 凭证分录辅助核算项目 Request VO */
export interface FmsVoucherEntryAuxiliaryItemSaveReqVO {
  typeId: number // 辅助核算类别编号
  itemId: number // 辅助核算项目编号
}

/** FMS 凭证分录保存 Request VO */
export interface FmsVoucherEntrySaveReqVO {
  id?: number // 凭证分录编号
  digest: string // 摘要内容
  subjectId: number // 科目编号
  quantity?: number // 数量
  unitPrice?: number // 单价
  debitAmount?: number // 借方金额
  creditAmount?: number // 贷方金额
  auxiliaries?: FmsVoucherEntryAuxiliaryItemSaveReqVO[] // 辅助核算项目数组
}

/** FMS 凭证保存 Request VO */
export interface FmsVoucherSaveReqVO {
  id?: number // 凭证编号
  accountSetId: number // 账套编号
  voucherWordId: number // 凭证字编号
  voucherNumber: number // 凭证号
  voucherTime: number // 凭证日期
  attachmentCount: number // 附单据张数
  entries: FmsVoucherEntrySaveReqVO[] // 凭证分录数组
}

/** FMS 凭证附件更新 Request VO */
export interface FmsVoucherAttachmentUpdateReqVO {
  id: number // 凭证编号
  accountSetId: number // 账套编号
  attachmentUrls?: string[] // 附件地址数组
}

/** FMS 凭证分页 Request VO */
export interface FmsVoucherPageReqVO extends PageParam {
  accountSetId: number // 账套编号
  ids?: number[] // 凭证编号数组
  voucherTime?: string[] // 凭证日期范围
  voucherWordId?: number // 凭证字编号
  voucherNumber?: number // 凭证号
  digest?: string // 摘要关键词
  subjectId?: number // 科目编号
  minAmount?: number // 最小金额
  maxAmount?: number // 最大金额
  creatorUserId?: number // 制单人后台用户编号
  status?: number // 审核状态，参见 FmsVoucherStatusEnum 枚举
}

/** FMS 凭证审核 Request VO */
export interface FmsVoucherReviewReqVO {
  accountSetId: number // 账套编号
  ids: number[] // 凭证编号数组
  status: number // 审核状态，参见 FmsVoucherStatusEnum 枚举
}

/** FMS 凭证整理 Request VO */
export interface FmsVoucherTidyReqVO {
  accountSetId: number // 账套编号
  month: string // 整理月份
  voucherWordId?: number // 凭证字编号，为空时整理全部凭证字
  startNumber: number // 起始编号
  type: number // 整理方式，参见 FmsVoucherTidyTypeEnum 枚举
}

/** FMS 凭证移动 Request VO */
export interface FmsVoucherMoveReqVO {
  accountSetId: number // 账套编号
  month: string // 凭证月份
  voucherWordId: number // 凭证字编号
  sourceNumber: number // 原凭证号
  targetNumber: number // 移动到的凭证号
}

/** FMS 凭证汇总查询 Request VO */
export interface FmsVoucherStatisticsReqVO {
  accountSetId: number // 账套编号
  startMonth: string // 开始会计期间
  endMonth: string // 结束会计期间
  voucherWordId?: number // 凭证字编号
  minVoucherNumber?: number // 最小凭证号
  maxVoucherNumber?: number // 最大凭证号
  minLevel?: number // 最小科目级次
  maxLevel?: number // 最大科目级次
}

/** FMS 凭证汇总 Response VO */
export interface FmsVoucherStatisticsRespVO {
  subjectId: number // 科目编号
  subjectCode: string // 科目编码
  subjectName: string // 科目名称
  level: number // 科目级次
  debitAmount: number // 借方金额
  creditAmount: number // 贷方金额
}

/** 查询凭证分页 */
export function getVoucherPage(params: FmsVoucherPageReqVO) {
  return http.get<PageResult<FmsVoucherRespVO>>('/fms/voucher/page', params)
}

/** 查询凭证详情 */
export function getVoucher(accountSetId: number, id: number) {
  return http.get<FmsVoucherRespVO>('/fms/voucher/get', { accountSetId, id })
}

/** 查询下一凭证号，voucherTime 格式为 YYYY-MM-DD HH:mm:ss */
export function getNextVoucherNumber(accountSetId: number, voucherWordId: number, voucherTime: string) {
  return http.get<number>('/fms/voucher/next-number', { accountSetId, voucherWordId, voucherTime })
}

/** 新增凭证 */
export function createVoucher(data: FmsVoucherSaveReqVO) {
  return http.post<number>('/fms/voucher/create', data)
}

/** 修改凭证 */
export function updateVoucher(data: FmsVoucherSaveReqVO) {
  return http.put<boolean>('/fms/voucher/update', data)
}

/** 修改凭证附件 */
export function updateVoucherAttachments(data: FmsVoucherAttachmentUpdateReqVO) {
  return http.put<boolean>('/fms/voucher/update-attachments', data)
}

/** 删除凭证（后端为批量接口，ids 逗号拼接） */
export function deleteVoucherList(accountSetId: number, ids: number[]) {
  return http.delete<boolean>('/fms/voucher/delete-list', undefined, { accountSetId, ids: ids.join(',') })
}

/** 修改凭证审核状态（批量） */
export function updateVoucherReviewStatus(data: FmsVoucherReviewReqVO) {
  return http.put<boolean>('/fms/voucher/update-review-status', data)
}

/** 审核凭证 */
export function reviewVoucher(accountSetId: number, ids: number[]) {
  return updateVoucherReviewStatus({ accountSetId, ids, status: 1 })
}

/** 反审核凭证 */
export function cancelReviewVoucher(accountSetId: number, ids: number[]) {
  return updateVoucherReviewStatus({ accountSetId, ids, status: 0 })
}

/** 删除单张凭证 */
export function deleteVoucher(accountSetId: number, id: number) {
  return deleteVoucherList(accountSetId, [id])
}

/** 整理凭证 */
export function tidyVoucher(data: FmsVoucherTidyReqVO) {
  return http.put<boolean>('/fms/voucher/tidy', data)
}

/** 移动凭证 */
export function moveVoucher(data: FmsVoucherMoveReqVO) {
  return http.put<boolean>('/fms/voucher/move', data)
}

/** 查询凭证汇总列表 */
export function getVoucherStatisticsList(params: FmsVoucherStatisticsReqVO) {
  return http.get<FmsVoucherStatisticsRespVO[]>('/fms/voucher/statistics/list', params)
}

import { http } from '@/http/http'

/** FMS 初始余额金额 Request VO（后端 FmsInitialBalanceSaveReqVO.Amounts） */
export interface FmsInitialBalanceAmountsSaveReqVO {
  openingAmount?: number // 期初金额
  openingQuantity?: number // 期初数量
  yearDebitAmount?: number // 本年累计借方金额
  yearDebitQuantity?: number // 本年累计借方数量
  yearCreditAmount?: number // 本年累计贷方金额
  yearCreditQuantity?: number // 本年累计贷方数量
  yearOpeningAmount?: number // 年初金额
  yearOpeningQuantity?: number // 年初数量
  profitLossAmount?: number // 实际损益发生额
  profitLossQuantity?: number // 实际损益发生数量
}

/** FMS 初始余额辅助核算余额 Request VO（后端 FmsInitialBalanceSaveReqVO.AssistBalance） */
export interface FmsInitialBalanceAssistBalanceSaveReqVO extends FmsInitialBalanceAmountsSaveReqVO {
  auxiliaryItemIds: number[] // 辅助核算项目编号数组
}

/** FMS 初始余额科目余额 Request VO（后端 FmsInitialBalanceSaveReqVO.Balance） */
export interface FmsInitialBalanceBalanceSaveReqVO extends FmsInitialBalanceAmountsSaveReqVO {
  subjectId: number // 科目编号
  assistBalances?: FmsInitialBalanceAssistBalanceSaveReqVO[] // 辅助核算余额数组
}

/** FMS 初始余额辅助核算配置 Response VO（后端 FmsInitialBalanceRespVO.AuxiliaryConfig） */
export interface FmsInitialBalanceAuxiliaryConfigRespVO {
  auxiliaryTypeId: number // 辅助核算类别编号
  type: number // 辅助核算类型
  name: string // 辅助核算类别名称
}

/** FMS 初始余额辅助核算项目 Response VO（后端 FmsInitialBalanceRespVO.AuxiliaryItem） */
export interface FmsInitialBalanceAuxiliaryItemRespVO {
  type: number // 辅助核算类型
  typeId: number // 辅助核算类别编号
  itemId: number // 辅助核算项目编号
  name: string // 辅助核算项目名称
}

/** FMS 初始余额辅助核算余额 Response VO（后端 FmsInitialBalanceRespVO.AssistBalance） */
export interface FmsInitialBalanceAssistBalanceRespVO {
  assistCombinationId: number // 辅助核算组合编号
  auxiliaries: FmsInitialBalanceAuxiliaryItemRespVO[] // 辅助核算项目数组
  openingAmount: number // 期初金额
  openingQuantity: number // 期初数量
  yearDebitAmount: number // 本年累计借方金额
  yearDebitQuantity: number // 本年累计借方数量
  yearCreditAmount: number // 本年累计贷方金额
  yearCreditQuantity: number // 本年累计贷方数量
  yearOpeningAmount: number // 年初金额
  yearOpeningQuantity: number // 年初数量
  profitLossAmount: number // 实际损益发生额
  profitLossQuantity: number // 实际损益发生数量
}

/** FMS 初始余额 Response VO */
export interface FmsInitialBalanceRespVO {
  id?: number // 初始余额编号
  subjectId: number // 科目编号
  subjectCode: string // 科目编码
  subjectName: string // 科目名称
  parentId?: number // 上级科目编号
  type: number // 科目类型
  balanceDirection: number // 余额方向
  quantityAccounting: boolean // 是否启用数量核算
  quantityUnit?: string // 数量单位
  auxiliaryAccounting: boolean // 是否启用辅助核算
  openingAmount: number // 期初金额
  openingQuantity: number // 期初数量
  yearDebitAmount: number // 本年累计借方金额
  yearDebitQuantity: number // 本年累计借方数量
  yearCreditAmount: number // 本年累计贷方金额
  yearCreditQuantity: number // 本年累计贷方数量
  yearOpeningAmount: number // 年初金额
  yearOpeningQuantity: number // 年初数量
  profitLossAmount: number // 实际损益发生额
  profitLossQuantity: number // 实际损益发生数量
  auxiliaryConfigs: FmsInitialBalanceAuxiliaryConfigRespVO[] // 辅助核算配置数组
  assistBalances: FmsInitialBalanceAssistBalanceRespVO[] // 辅助核算余额数组
}

/** FMS 初始余额保存 Request VO */
export interface FmsInitialBalanceSaveReqVO {
  accountSetId: number // 账套编号
  balances: FmsInitialBalanceBalanceSaveReqVO[] // 科目余额数组
}

/** FMS 试算平衡 Response VO */
export interface FmsTrialBalanceRespVO {
  openingDebitAmount: number // 期初借方金额
  openingCreditAmount: number // 期初贷方金额
  openingDifferenceAmount: number // 期初差额
  yearDebitAmount: number // 本年累计借方金额
  yearCreditAmount: number // 本年累计贷方金额
  yearDifferenceAmount: number // 本年累计差额
  balanced: boolean // 是否平衡
}

/** 查询初始余额列表 */
export function getInitialBalanceList(accountSetId: number, subjectType: number) {
  return http.get<FmsInitialBalanceRespVO[]>('/fms/config/initial-balance/list', { accountSetId, subjectType })
}

/** 保存初始余额 */
export function saveInitialBalance(data: FmsInitialBalanceSaveReqVO) {
  return http.put<boolean>('/fms/config/initial-balance/save', data)
}

/** 查询试算平衡结果 */
export function getTrialBalance(accountSetId: number) {
  return http.get<FmsTrialBalanceRespVO>('/fms/config/initial-balance/trial-balance', { accountSetId })
}

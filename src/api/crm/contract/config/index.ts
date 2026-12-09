import { http } from '@/http/http'

/** 合同配置 Response VO */
export interface CrmContractConfigRespVO {
  notifyEnabled?: boolean // 是否开启提前提醒
  notifyDays?: number // 提前提醒天数
}

/** 合同配置 Request VO */
export interface CrmContractConfigSaveReqVO {
  notifyEnabled?: boolean // 是否开启提前提醒
  notifyDays?: number // 提前提醒天数
}

/** 查询合同配置 */
export function getContractConfig() {
  return http.get<CrmContractConfigRespVO>('/crm/contract-config/get')
}

/** 更新合同配置 */
export function saveContractConfig(data: CrmContractConfigSaveReqVO) {
  return http.put<boolean>('/crm/contract-config/save', data)
}

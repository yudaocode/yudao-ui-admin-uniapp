import type { HrmEmployeeFieldConfigRespVO } from '@/api/hrm/employee/config'
import { http } from '@/http/http'

/** 查询当前员工的档案字段配置列表 */
export function getPortalEmployeeFieldConfigList() {
  return http.get<HrmEmployeeFieldConfigRespVO[]>('/hrm/portal/employee/field-config/list')
}

import type { HrmEmployeeQuitInfoRespVO } from '@/api/hrm/employee/quit-info'
import { http } from '@/http/http'

/** 查询当前员工的离职信息 */
export function getPortalEmployeeQuitInfo() {
  return http.get<HrmEmployeeQuitInfoRespVO>('/hrm/portal/employee/quit-info/get')
}

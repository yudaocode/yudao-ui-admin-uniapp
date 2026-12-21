import type { HrmEmployeeContactRespVO } from '@/api/hrm/employee/contact'
import { http } from '@/http/http'

/** 查询当前员工的联系人列表 */
export function getPortalEmployeeContactList() {
  return http.get<HrmEmployeeContactRespVO[]>('/hrm/portal/employee/contact/list')
}

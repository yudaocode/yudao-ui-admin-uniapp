import { http } from '@/http/http'

/** 员工个人备忘 */
export interface HrmEmployeePersonalNoteCreateReqVO {
  content: string // 备忘内容
  reminderTime: Date | number // 提醒时间
}

/** 新增员工个人备忘 */
export function createEmployeePersonalNote(data: HrmEmployeePersonalNoteCreateReqVO) {
  return http.post<number>('/hrm/employee/personal-note/create', data)
}

/** 删除员工个人备忘 */
export function deleteEmployeePersonalNote(id: number) {
  return http.delete<boolean>(`/hrm/employee/personal-note/delete?id=${id}`)
}

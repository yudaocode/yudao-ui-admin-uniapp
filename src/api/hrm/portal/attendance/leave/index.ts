import type { HrmAttendanceLeaveRespVO } from '@/api/hrm/attendance/leave'
import { http } from '@/http/http'

/** 员工端请假申请创建请求 */
export interface HrmAttendanceLeaveCreateReqVO {
  type: string // 请假类型
  startTime: Date // 请假开始时间
  endTime: Date // 请假结束时间
  day: number // 请假天数
  reason: string // 请假事由
  remark?: string // 备注
}

/** 员工端请假申请取消请求 */
export interface HrmAttendanceLeaveCancelReqVO {
  id: number // 请假记录编号
  reason: string // 取消原因
}

/** 查询我的请假申请列表 */
export function getMyAttendanceLeaveList() {
  return http.get<HrmAttendanceLeaveRespVO[]>('/hrm/portal/attendance/leave/list')
}

/** 新增我的请假申请 */
export function createMyAttendanceLeave(data: HrmAttendanceLeaveCreateReqVO) {
  return http.post<number>('/hrm/portal/attendance/leave/create', data)
}

/** 取消我的请假申请 */
export function cancelMyAttendanceLeave(data: HrmAttendanceLeaveCancelReqVO) {
  return http.put<boolean>('/hrm/portal/attendance/leave/cancel', data)
}

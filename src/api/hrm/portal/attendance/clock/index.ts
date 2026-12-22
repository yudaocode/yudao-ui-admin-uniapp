import { http } from '@/http/http'

/** 员工端打卡地点 */
export interface PortalAttendanceClockPoint {
  name?: string // 地点名称
  address?: string // 定位地址
  latitude?: number // 纬度（百度 BD09）
  longitude?: number // 经度（百度 BD09）
  radius?: number // 有效半径（米）
}

/** 员工端打卡 WiFi */
export interface PortalAttendanceClockWifi {
  ssid?: string // WiFi 名称
  mac?: string // MAC 地址
}

/** 下一次打卡动作 */
export interface PortalAttendanceNextClock {
  type?: number // 打卡类型
  stage?: number // 打卡阶段
  buttonStatus?: number // 按钮状态
  attendanceTime?: Date // 应打卡时间
}

/** 当日打卡时间线 */
export interface PortalAttendanceClockTimelineItem {
  type?: number // 打卡类型
  attendanceTime?: Date // 应打卡时间
  clockTime?: Date // 实际打卡时间
  status?: number // 打卡状态
  missCard?: boolean // 是否缺卡
  address?: string // 打卡地址
}

/** 员工端打卡详情 */
export interface HrmPortalAttendanceClockDetailRespVO {
  groupName?: string // 考勤组名称
  openPointCard?: boolean // 是否启用定位打卡
  openWifiCard?: boolean // 是否启用 WiFi 打卡
  attendanceDate?: string // 班次所属考勤日
  shiftTitle?: string // 班次标题
  restDay?: boolean // 是否休息日
  onDutyAttendanceTime?: Date // 上班应打卡时间
  offDutyAttendanceTime?: Date // 下班应打卡时间
  points?: PortalAttendanceClockPoint[] // 打卡地点列表
  wifis?: PortalAttendanceClockWifi[] // WiFi 列表
  nextClock?: PortalAttendanceNextClock // 下一次打卡动作
  timeline?: PortalAttendanceClockTimelineItem[] // 当日打卡时间线
}

/** 员工端手机打卡请求 */
export interface HrmPortalAttendanceClockCreateReqVO {
  address?: string // 打卡地址
  longitude?: number // 经度（百度 BD09）
  latitude?: number // 纬度（百度 BD09）
  ssid?: string // WiFi 名称
  mac?: string // WiFi MAC 地址
}

/** 员工端考勤记录 VO */
export interface HrmPortalAttendanceRecordRespVO {
  id: number // 打卡记录编号
  employeeId: number // 打卡员工编号
  clockTime: Date // 打卡时间
  type?: number // 打卡类型
  attendanceTime?: Date // 应打卡时间
  sourceType?: number // 打卡来源
  status?: number // 打卡状态
  stage?: number // 打卡阶段
  address?: string // 打卡地址
  longitude?: number // 经度
  latitude?: number // 纬度
  ssid?: string // WiFi 名称
  mac?: string // WiFi MAC 地址
  remark?: string // 备注
}

/** 获得我的打卡详情 */
export function getMyAttendanceClockDetail() {
  return http.get<HrmPortalAttendanceClockDetailRespVO>('/hrm/portal/attendance/clock/get-detail')
}

/** 手机端打卡 */
export function createMyAttendanceClock(data: HrmPortalAttendanceClockCreateReqVO) {
  return http.post<number>('/hrm/portal/attendance/clock/create', data)
}

/** 查询我的考勤记录列表 */
export function getAttendanceRecordList(params?: { year?: number, month?: number }) {
  return http.get<HrmPortalAttendanceRecordRespVO[]>('/hrm/portal/attendance/clock/list', params)
}

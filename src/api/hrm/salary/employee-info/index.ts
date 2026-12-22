import type { PageParam, PageResult } from '@/http/types'
import type { HrmEmployeeStatusCountRespVO } from '@/api/hrm/employee'
import type { HrmSalaryOptionValueVO } from '@/api/hrm/salary/config/option'
import { http } from '@/http/http'

/** 员工薪资档案 */
export interface HrmSalaryEmployeeInfoRespVO {
  id?: number // 员工薪资编号
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  mobile?: string // 手机号
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  postName?: string // 岗位名称
  entryStatus?: number // 入职状态
  status?: number // 员工状态
  entryTime?: Date // 入职时间
  regularTime?: Date // 转正时间
  changeReason?: number // 调整原因
  effectTime?: Date // 生效日期
  changeType?: number // 薪资状态
  probationSalary?: number // 试用期工资
  regularSalary?: number // 正式工资
  remark?: string // 备注
  salaryOptions?: HrmSalaryOptionValueVO[] // 薪资项列表
  probationSalaryOptions?: HrmSalaryOptionValueVO[] // 试用期薪资项列表
  createTime?: Date // 创建时间
}

/** 员工薪资档案更新请求 */
export interface HrmSalaryEmployeeInfoUpdateReqVO {
  id?: number // 定薪/调薪记录编号；编辑待生效或已取消记录时传入
  employeeId?: number // 员工编号
  recordType?: number // 记录类型，参见 HrmSalaryChangeRecordTypeEnum 枚举
  changeReason?: number // 调整原因，参见 HrmSalaryChangeReasonEnum 枚举
  effectTime?: Date | number // 生效日期
  remark?: string // 备注
  salaryOptions?: HrmSalaryOptionValueVO[] // 薪资项列表
  probationSalaryOptions?: HrmSalaryOptionValueVO[] // 试用期薪资项列表
}

/** 员工薪资档案批量更新请求 */
export interface HrmSalaryEmployeeInfoUpdateListReqVO {
  employeeIds: number[] // 员工编号列表
  deptIds: number[] // 部门编号列表
  type: number // 调薪方式，参见 HrmSalaryBatchAdjustTypeEnum 枚举
  changeReason?: number // 调整原因，参见 HrmSalaryChangeReasonEnum 枚举
  effectTime?: Date | number // 生效日期
  remark?: string // 备注
  salaryOptions: HrmSalaryOptionValueVO[] // 薪资项列表
}

/** 员工薪资档案批量更新响应 */
export interface HrmSalaryEmployeeInfoUpdateListRespVO {
  successEmployeeIds: number[] // 成功员工编号列表
  failureEmployeeReasons: Record<number, string> // 失败员工及原因
}

/** HRM 员工薪资信息分页 Request VO */
export interface HrmSalaryEmployeeInfoPageReqVO extends PageParam {
  employeeId?: number // 员工编号
  employeeIds?: number[] // 员工编号列表
  changeType?: number // 调整类型
  search?: string // 员工姓名或工号
  deptId?: number // 部门编号
  postName?: string // 岗位名称
  status?: number // 员工状态
  entryStatus?: number // 入职状态
  statusCategory?: number // 员工状态页签
}

/** 查询员工薪资信息分页 */
export function getSalaryEmployeeInfoPage(params: HrmSalaryEmployeeInfoPageReqVO) {
  return http.get<PageResult<HrmSalaryEmployeeInfoRespVO>>('/hrm/salary/employee-info/page', params)
}

/** 获得员工薪资档案状态数量 */
export function getSalaryEmployeeInfoStatusCount(params: Record<string, any>) {
  return http.get<HrmEmployeeStatusCountRespVO[]>('/hrm/salary/employee-info/status-count', params)
}

/** 查询员工薪资信息 */
export function getSalaryEmployeeInfo(employeeId: number) {
  return http.get<HrmSalaryEmployeeInfoRespVO | null>('/hrm/salary/employee-info/get', { employeeId })
}

/** 获得最早调薪生效日期 */
export function getSalaryAdjustmentMinEffectDate() {
  return http.get<string>('/hrm/salary/employee-info/get-adjustment-min-effect-date')
}

/** 更新员工薪资信息 */
export function updateSalaryEmployeeInfo(data: HrmSalaryEmployeeInfoUpdateReqVO) {
  return http.put<number>('/hrm/salary/employee-info/update', data)
}

/** 批量更新员工薪资档案 */
export function updateSalaryEmployeeInfoList(data: HrmSalaryEmployeeInfoUpdateListReqVO) {
  return http.put<HrmSalaryEmployeeInfoUpdateListRespVO>('/hrm/salary/employee-info/update-list', data)
}

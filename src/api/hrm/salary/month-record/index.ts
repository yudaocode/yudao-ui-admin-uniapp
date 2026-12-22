import type { PageParam, PageResult } from '@/http/types'
import type { HrmSalaryOptionRespVO, HrmSalaryOptionValueVO } from '@/api/hrm/salary/config/option'
import { http } from '@/http/http'

/** 月度工资表 */
export interface HrmSalaryMonthRecordRespVO {
  id?: number // 编号
  title?: string // 标题
  year?: number // 年份
  month?: number // 月份
  employeeCount?: number // 员工数量
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  expectedPaySalary?: number // 应发工资
  personalInsuranceAmount?: number // 个人社保金额
  personalProvidentFundAmount?: number // 个人公积金金额
  personalTax?: number // 个人所得税
  realPaySalary?: number // 实发工资
  corporateInsuranceAmount?: number // 公司社保金额
  corporateProvidentFundAmount?: number // 公司公积金金额
  status?: number // 工资表状态
  optionHeaders?: HrmSalaryOptionRespVO[] // 薪资项表头
  createTime?: Date // 创建时间
}

/** 薪资核算就绪员工 */
export interface SalaryPayrollReadinessEmployee {
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  postName?: string // 职位名称
  entryStatus?: number // 入职状态
  status?: number // 员工状态
  entryTime?: Date // 入职时间
}

/** 薪资核算就绪状态 */
export interface HrmSalaryPayrollReadinessRespVO {
  monthRecordId?: number // 工资表编号
  title?: string // 标题
  year?: number // 年份
  month?: number // 月份
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  socialSecurityYearMonth?: string // 社保年月
  payrollEmployeeCount?: number // 计薪员工人数
  salaryEmployeeCount?: number // 已定薪员工人数
  noSalaryEmployeeCount?: number // 未定薪员工人数
  noSalaryGroupEmployeeCount?: number // 未分配薪资组员工人数
  changeEmployeeCount?: number // 异动员工人数
  changeTypeCountMap?: Record<number, number> // 变更类型数量映射
  noSalaryEmployees?: SalaryPayrollReadinessEmployee[] // 未定薪员工列表
  noSalaryGroupEmployees?: SalaryPayrollReadinessEmployee[] // 未分配薪资组员工列表
}

/** HRM 月度工资表分页 Request VO */
export interface HrmSalaryMonthRecordPageReqVO extends PageParam {
  year?: number // 年份
  month?: number // 月份
  status?: number // 核算状态，参见 HrmSalaryMonthRecordStatusEnum 枚举
}

/** 创建下月工资表 */
export function createNextSalaryMonthRecord() {
  return http.post<number>('/hrm/salary/month-record/create-next')
}

/** 删除月度工资表 */
export function deleteSalaryMonthRecord(id: number) {
  return http.delete<boolean>(`/hrm/salary/month-record/delete?id=${id}`)
}

/** 查询月度工资表分页 */
export function getSalaryMonthRecordPage(params: HrmSalaryMonthRecordPageReqVO) {
  return http.get<PageResult<HrmSalaryMonthRecordRespVO>>('/hrm/salary/month-record/page', params)
}

/** 查询月度工资表 */
export function getSalaryMonthRecord(id: number) {
  return http.get<HrmSalaryMonthRecordRespVO>(`/hrm/salary/month-record/get?id=${id}`)
}

/** 获得最近月度工资表 */
export function getLastSalaryMonthRecord() {
  return http.get<HrmSalaryMonthRecordRespVO>('/hrm/salary/month-record/last')
}

/** 获得薪资核算就绪状态 */
export function getSalaryPayrollReadiness(monthRecordId?: number) {
  return http.get<HrmSalaryPayrollReadinessRespVO | null>('/hrm/salary/month-record/payroll-readiness', {
    monthRecordId,
  })
}

/** 获得月度工资薪资项汇总 */
export function getSalaryMonthOptionSummary(params: Record<string, any>) {
  return http.get<HrmSalaryOptionValueVO[]>('/hrm/salary/month-record/option-summary', params)
}

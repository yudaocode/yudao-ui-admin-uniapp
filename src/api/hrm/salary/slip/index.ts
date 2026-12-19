import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 工资条薪资项 */
export interface SalarySlipOption {
  name?: string // 工资项名称
  type?: number // 工资项类型
  code?: number // 工资项编码
  value?: number // 工资项金额
  remark?: string // 备注
  sort?: number // 排序
  children?: SalarySlipOption[] // 子工资条项
}

/** 工资条 */
export interface HrmSalarySlipRespVO {
  id?: number // 工资条编号
  sendRecordId?: number // 工资条发放记录编号
  monthEmployeeRecordId?: number // 员工月度工资记录编号
  employeeId?: number // 员工编号
  employeeName?: string // 员工姓名
  jobNumber?: string // 工号
  mobile?: string // 手机号
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  postName?: string // 岗位名称
  year?: number // 年份
  month?: number // 月份
  readStatus?: number // 查看状态
  realPaySalary?: number // 实发工资
  remark?: string // 备注
  options?: SalarySlipOption[] // 工资条项
  createTime?: Date // 创建时间
}

/** 工资条备注修改请求 */
export interface HrmSalarySlipRemarkReqVO {
  id: number // 工资条编号
  remark?: string // 备注
}

/** HRM 工资条分页 Request VO */
export interface HrmSalarySlipPageReqVO extends PageParam {
  sendRecordId?: number // 工资条记录编号
  employeeId?: number // 员工编号
  employeeIds?: number[] // 员工编号列表
  search?: string // 搜索关键字
  deptId?: number // 部门编号
  readStatus?: number // 已读状态
  remark?: string // 备注
}

/** 获得工资条分页 */
export function getSalarySlipPage(params: HrmSalarySlipPageReqVO) {
  return http.get<PageResult<HrmSalarySlipRespVO>>('/hrm/salary/slip/page', params)
}

/** 获得工资条详情 */
export function getSalarySlip(id: number) {
  return http.get<HrmSalarySlipRespVO>(`/hrm/salary/slip/get?id=${id}`)
}

/** 修改工资条备注 */
export function updateSalarySlipRemark(data: HrmSalarySlipRemarkReqVO) {
  return http.put<boolean>('/hrm/salary/slip/remark', data)
}

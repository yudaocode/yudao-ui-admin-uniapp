import { http } from '@/http/http'

/** AJ 报表基本信息（大屏、数据报表、打印模板列表共用） */
export interface AjReport {
  id?: number
  code: string // 报表编码：未删除的报表中唯一
  name: string
  groupName?: string
  type: string // 报表类型，见 AJ_REPORT_TYPE
  picUrl?: string // 缩略图完整地址
  description?: string // 描述；打印模板为备注
  author?: string
  status?: number // 状态，参见 CommonStatusEnum 枚举
  version?: number // 乐观锁版本号：修改时取自详情带回，0 是合法值
  viewScope?: number // 可见范围，见 AJ_VIEW_SCOPE；只在详情返回
  viewUserIds?: number[] // 可见用户编号；只在详情返回
  viewRoleIds?: number[] // 可见角色编号；只在详情返回
  createTime?: Date
  updateTime?: Date
}

/** 复制报表请求：数据报表、大屏、打印模板共用 */
export interface AjReportCopyReq {
  id: number // 源编号
  name: string // 新名称
  code: string // 新编码
}

/** 按编码获得报表基本信息：只返回编号、编码、名称、类型、状态；打印模板、无权限、不可见均按不存在拒绝 */
export function getReportByCode(code: string) {
  return http.get<AjReport>('/report/aj/report/get-by-code', { code })
}

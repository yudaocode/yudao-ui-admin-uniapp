import type { PageParam } from '@/http/types'
import { http } from '@/http/http'

/** AJ 报表 Response VO（大屏、数据报表、打印模板列表共用） */
export interface AjReportRespVO {
  id: number // 编号
  code: string // 报表编码：未删除的报表中唯一
  name: string // 报表名称
  groupName?: string // 分组
  type: string // 报表类型，见 AJ_REPORT_TYPE
  picUrl?: string // 缩略图完整地址
  description?: string // 描述；打印模板为备注
  author?: string // 报表作者
  status?: number // 状态，参见 CommonStatusEnum 枚举
  version?: number // 乐观锁版本号：修改时取自详情带回，0 是合法值
  viewScope?: number // 可见范围，见 AJ_VIEW_SCOPE；只在详情返回
  viewUserIds?: number[] // 可见用户编号；只在详情返回
  viewRoleIds?: number[] // 可见角色编号；只在详情返回
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AJ 报表新增/修改 Request VO */
export interface AjReportSaveReqVO {
  id?: number // 编号，修改时必填
  code: string // 报表编码：未删除的报表中唯一，创建后不可改
  name: string // 报表名称
  groupName?: string // 分组
  type: string // 报表类型，见 AJ_REPORT_TYPE；创建后不可改
  picUrl?: string // 缩略图完整地址
  description?: string // 报表描述
  author?: string // 报表作者
  status?: number // 状态，参见 CommonStatusEnum 枚举
  version?: number // 乐观锁版本号：修改时取自详情带回，0 是合法值
  viewScope?: number // 可见范围，见 AJ_VIEW_SCOPE；修改时与两个名单都不传表示不修改可见范围
  viewUserIds?: number[] // 可见用户编号
  viewRoleIds?: number[] // 可见角色编号
}

/** AJ 报表分页 Request VO */
export interface AjReportPageReqVO extends PageParam {
  name?: string // 报表名称，模糊匹配
  code?: string // 报表编码，模糊匹配
  author?: string // 报表作者，模糊匹配
  type?: string // 报表类型，参见 AjReportTypeEnum 枚举
}

/** AJ 报表复制 Request VO：数据报表、大屏、打印模板共用 */
export interface AjReportCopyReqVO {
  id: number // 源编号
  name: string // 新名称
  code: string // 新编码
}

/** 按编码获得报表基本信息：只返回编号、编码、名称、类型、状态；打印模板、无权限、不可见均按不存在拒绝 */
export function getReportByCode(code: string) {
  return http.get<AjReportRespVO>('/report/aj/report/get-by-code', { code })
}

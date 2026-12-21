import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AJ 数据源 Response VO */
export interface AjDataSourceRespVO {
  id: number // 编号
  code: string // 数据源编码：数据集通过 sourceCode 引用
  name: string // 数据源名称
  description?: string // 数据源描述
  type: string // 数据源类型，见字典 DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE
  config?: string // 连接配置 JSON 字符串，分页不返回
  status?: number // 状态，参见 CommonStatusEnum 枚举
  version?: number // 版本号，修改时带回
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AJ 数据源分页 Request VO */
export interface AjDataSourcePageReqVO extends PageParam {
  code?: string // 数据源编码，模糊匹配
  name?: string // 数据源名称，模糊匹配
  type?: string // 数据源类型，参见 AjDataSourceTypeEnum 枚举
}

/** 数据源类型 Response VO */
export interface AjDataSourceTypeRespVO {
  type: string // 数据源类型，参见 AjDataSourceTypeEnum 枚举
  fields: {
    name: string // 在 config 里的键
    label: string // 显示名
    inputType?: string // 输入框类型：text、password、textarea
  }[] // 连接表单的字段
}

/** 查询数据源分页：不返回连接配置 */
export function getDataSourcePage(params: AjDataSourcePageReqVO) {
  return http.get<PageResult<AjDataSourceRespVO>>('/report/aj/data-source/page', params)
}

/** 查询数据源 */
export function getDataSource(id: number) {
  return http.get<AjDataSourceRespVO | null>(`/report/aj/data-source/get?id=${id}`)
}

/** 删除数据源 */
export function deleteDataSource(id: number) {
  return http.delete<boolean>(`/report/aj/data-source/delete?id=${id}`)
}

/** 查询数据源类型的连接表单字段：详情按它显示连接项的名称 */
export function getDataSourceTypeList() {
  return http.get<AjDataSourceTypeRespVO[]>('/report/aj/data-source/type-list')
}

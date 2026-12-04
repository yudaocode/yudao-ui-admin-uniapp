import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AJ 数据源 */
export interface AjDataSource {
  id?: number
  code: string // 数据源编码：数据集通过 sourceCode 引用
  name: string
  description?: string
  type: string // 数据源类型，见字典 DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE
  config?: string // 连接配置 JSON：只在详情返回；口令及第三方鉴权的请求头、请求体一律为空串
  status?: number
  version?: number
  createTime?: Date
  updateTime?: Date
}

/** 数据源类型的连接表单字段 */
export interface AjDataSourceTypeField {
  name: string // 在 config 里的键
  label: string
  inputType?: string // text、password、textarea、select
}

/** 数据源类型 */
export interface AjDataSourceType {
  type: string
  fields: AjDataSourceTypeField[]
}

/** 获取数据源分页列表：不返回连接配置 */
export function getDataSourcePage(params: PageParam) {
  return http.get<PageResult<AjDataSource>>('/report/aj/data-source/page', params)
}

/** 获取数据源详情 */
export function getDataSource(id: number) {
  return http.get<AjDataSource>(`/report/aj/data-source/get?id=${id}`)
}

/** 删除数据源 */
export function deleteDataSource(id: number) {
  return http.delete<boolean>(`/report/aj/data-source/delete?id=${id}`)
}

/** 获取数据源类型的连接表单字段：详情按它显示连接项的名称 */
export function getDataSourceTypeList() {
  return http.get<AjDataSourceType[]>('/report/aj/data-source/type-list')
}

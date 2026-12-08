import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 参数配置分页 Request VO */
export interface ConfigPageReqVO extends PageParam {
  name?: string // 参数名称，模糊匹配
  key?: string // 参数键名，模糊匹配
  type?: number // 参数类型，参见 SysConfigTypeEnum 枚举
  createTime?: string[] // 创建时间
}

/** 参数配置创建/修改 Request VO */
export interface ConfigSaveReqVO {
  id?: number // 参数配置序号
  category: string // 参数分组
  name: string // 参数名称
  key: string // 参数键名
  value: string // 参数键值
  visible: boolean // 是否可见
  remark?: string // 备注
}

/** 参数配置信息 Response VO */
export interface ConfigRespVO {
  id: number // 参数配置序号
  category: string // 参数分类
  name: string // 参数名称
  key: string // 参数键名
  value: string // 参数键值
  type: number // 参数类型，参见 SysConfigTypeEnum 枚举
  visible: boolean // 是否可见
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 获得参数配置分页 */
export function getConfigPage(params: ConfigPageReqVO) {
  return http.get<PageResult<ConfigRespVO>>('/infra/config/page', params)
}

/** 获得参数配置 */
export function getConfig(id: number) {
  return http.get<ConfigRespVO>(`/infra/config/get?id=${id}`)
}

/** 根据参数键名查询参数值 */
export function getConfigValueByKey(key: string) {
  return http.get<string>(`/infra/config/get-value-by-key?key=${key}`)
}

/** 创建参数配置 */
export function createConfig(data: ConfigSaveReqVO) {
  return http.post<number>('/infra/config/create', data)
}

/** 更新参数配置 */
export function updateConfig(data: ConfigSaveReqVO) {
  return http.put<boolean>('/infra/config/update', data)
}

/** 删除参数配置 */
export function deleteConfig(id: number) {
  return http.delete<boolean>(`/infra/config/delete?id=${id}`)
}

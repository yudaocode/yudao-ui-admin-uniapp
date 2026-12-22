import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const AJ_DATA_REQUEST_TIMEOUT = 60000 // 取数类请求超时：后端读超时、SQL 超时默认 30 秒，另有脚本转换时间

/** 数据集查询参数 */
export interface AjDataSetParam {
  id?: number // 编号；新增的参数为空
  name: string // 参数名，对应 SQL 里的 ${参数名}
  description?: string // 参数描述
  type?: string // 参数类型
  sampleValue?: string // 示例值
  required: boolean // 是否必填
  validationScript?: string // 校验脚本（JS）
  sort?: number // 排序
}

/** 数据集数据转换 */
export interface AjDataSetTransform {
  id?: number // 编号；新增的转换为空
  type: string // 转换类型，参见 AjDataSetTransformTypeEnum 枚举
  transformScript?: string // 转换脚本：js、javaBean 类型为脚本，dict 类型为字段映射 JSON
  sort?: number // 排序
  stage?: string // 执行阶段，参见 AjDataSetTransformStageEnum 枚举
}

/** AJ 数据集 Response VO（详情含参数和转换） */
export interface AjDataSetRespVO {
  id: number // 编号
  code: string // 数据集编码
  name: string // 数据集名称
  description?: string // 数据集描述
  type: string // 数据集类型，参见 AjDataSetTypeEnum 枚举
  sourceCode?: string // 数据源编码
  query?: string // 查询内容：sql 类型为查询 SQL，http 类型为 { apiUrl, method, header, body } 的 JSON
  sampleResult?: string // 结果样例 JSON
  status?: number // 状态，参见 CommonStatusEnum 枚举
  cacheTime?: number // 结果缓存时长，单位：秒；0 或空不缓存
  version?: number // 版本号，修改时带回
  params?: AjDataSetParam[] // 查询参数，仅详情返回
  transforms?: AjDataSetTransform[] // 数据转换，仅详情返回
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AJ 数据集分页 Request VO */
export interface AjDataSetPageReqVO extends PageParam {
  code?: string // 数据集编码，模糊匹配
  name?: string // 数据集名称，模糊匹配
  sourceCode?: string // 数据源编码
  type?: string // 数据集类型，参见 AjDataSetTypeEnum 枚举
}

/** AJ 数据集复制 Request VO */
export interface AjDataSetCopyReqVO {
  id: number // 被复制的数据集编号
  code: string // 新数据集编码
  name: string // 新数据集名称
}

/** AJ 数据集测试预览 Request VO */
export interface AjDataSetTestReqVO {
  id?: number // 修改已有数据集时传入：没有脚本权限、脚本未改动时也能测试预览
  type: string // 数据集类型，参见 AjDataSetTypeEnum 枚举
  sourceCode?: string // 数据源编码；http 类型不需要
  query?: string // 查询内容：sql 类型为查询 SQL，http 类型为请求信息 JSON
  params?: AjDataSetParam[] // 查询参数
  transforms?: AjDataSetTransform[] // 数据转换
}

/** AJ 数据集测试预览 Response VO */
export interface AjDataSetTestRespVO extends PageResult<Record<string, any>> {
  columns?: string[] // SQL 结果集的列名，仅关系型数据源返回，零行时也返回
}

/** 查询数据集分页 */
export function getDataSetPage(params: AjDataSetPageReqVO) {
  return http.get<PageResult<AjDataSetRespVO>>('/report/aj/data-set/page', params)
}

/** 查询数据集详情 */
export function getDataSet(id: number) {
  return http.get<AjDataSetRespVO>(`/report/aj/data-set/get?id=${id}`)
}

/** 删除数据集 */
export function deleteDataSet(id: number) {
  return http.delete<boolean>(`/report/aj/data-set/delete?id=${id}`)
}

/** 复制数据集：连同查询参数、数据转换；含脚本时另需脚本权限 */
export function copyDataSet(data: AjDataSetCopyReqVO) {
  return http.post<number>('/report/aj/data-set/copy', data)
}

/** 测试预览：带 id 且脚本未改动时，没有脚本权限也能预览；需要新增或修改权限 */
export function testDataSet(data: AjDataSetTestReqVO) {
  return http.post<AjDataSetTestRespVO>('/report/aj/data-set/test', data, undefined, undefined, { timeout: AJ_DATA_REQUEST_TIMEOUT })
}

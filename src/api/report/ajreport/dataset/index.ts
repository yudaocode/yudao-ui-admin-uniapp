import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

const AJ_DATA_REQUEST_TIMEOUT = 60000 // 取数类请求超时：后端读超时、SQL 超时默认 30 秒，另有脚本转换时间

/** 数据集查询参数 */
export interface AjDataSetParam {
  id?: number
  name: string
  description?: string
  type?: string
  sampleValue?: string
  required: boolean
  validationScript?: string
  sort?: number
}

/** 数据集数据转换 */
export interface AjDataSetTransform {
  id?: number
  type: string // js、javaBean、dict
  transformScript?: string
  sort?: number
  stage?: string // before 前置处理、after 后置转换（默认）
}

/** AJ 数据集（详情含参数和转换） */
export interface AjDataSet {
  id?: number
  code: string
  name: string
  description?: string
  type: string // sql、http
  sourceCode?: string
  query?: string // SQL 文本；HTTP 类型为 { apiUrl, method, header, body } 的 JSON
  sampleResult?: string // 结果样例 JSON
  status?: number
  cacheTime?: number // 结果缓存秒数，0 或空不缓存
  version?: number
  params?: AjDataSetParam[]
  transforms?: AjDataSetTransform[]
  createTime?: Date
  updateTime?: Date
}

/** 测试预览结果 */
export interface AjDataSetTestResp extends PageResult<Record<string, any>> {
  columns?: string[]
}

/** 获取数据集分页列表 */
export function getDataSetPage(params: PageParam) {
  return http.get<PageResult<AjDataSet>>('/report/aj/data-set/page', params)
}

/** 获取数据集详情 */
export function getDataSet(id: number) {
  return http.get<AjDataSet>(`/report/aj/data-set/get?id=${id}`)
}

/** 删除数据集 */
export function deleteDataSet(id: number) {
  return http.delete<boolean>(`/report/aj/data-set/delete?id=${id}`)
}

/** 复制数据集：连同查询参数、数据转换；含脚本时另需脚本权限 */
export function copyDataSet(data: { id: number, code: string, name: string }) {
  return http.post<number>('/report/aj/data-set/copy', data)
}

/** 测试预览：带 id 且脚本未改动时，没有脚本权限也能预览；需要新增或修改权限 */
export function testDataSet(data: Pick<AjDataSet, 'id' | 'type' | 'sourceCode' | 'query' | 'params' | 'transforms'>) {
  return http.post<AjDataSetTestResp>('/report/aj/data-set/test', data, undefined, undefined, { timeout: AJ_DATA_REQUEST_TIMEOUT })
}

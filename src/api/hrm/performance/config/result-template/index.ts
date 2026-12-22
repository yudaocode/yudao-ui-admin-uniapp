import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 绩效结果等级 */
export interface ResultLevel {
  name: string // 等级名称
  minScore: number // 最低分数
  maxScore: number // 最高分数
  coefficient: number // 绩效系数
}

/** 绩效结果模板保存 Request VO */
export interface HrmPerformanceResultTemplateSaveReqVO {
  id?: number // 结果模板编号
  name: string // 结果模板名称
  levels: ResultLevel[] // 结果等级列表
}

/** 绩效结果模板 Response VO */
export interface HrmPerformanceResultTemplateRespVO {
  id?: number // 结果模板编号
  name: string // 结果模板名称
  levels: ResultLevel[] // 结果等级列表
  status?: number // 状态，参见 CommonStatusEnum 枚举
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** HRM 绩效结果模板分页 Request VO */
export interface HrmPerformanceResultTemplatePageReqVO extends PageParam {
  name?: string // 结果模板名称，模糊匹配
}

/** 新增绩效结果模板 */
export function createPerformanceResultTemplate(data: HrmPerformanceResultTemplateSaveReqVO) {
  return http.post<number>('/hrm/performance/result-template/create', data)
}

/** 更新绩效结果模板 */
export function updatePerformanceResultTemplate(data: HrmPerformanceResultTemplateSaveReqVO) {
  return http.put<boolean>('/hrm/performance/result-template/update', data)
}

/** 删除绩效结果模板 */
export function deletePerformanceResultTemplate(id: number) {
  return http.delete<boolean>(`/hrm/performance/result-template/delete?id=${id}`)
}

/** 批量删除绩效结果模板 */
export function deletePerformanceResultTemplateList(ids: number[]) {
  return http.delete<boolean>('/hrm/performance/result-template/delete-list', undefined, {
    ids: ids.join(','),
  })
}

/** 查询绩效结果模板详情 */
export function getPerformanceResultTemplate(id: number) {
  return http.get<HrmPerformanceResultTemplateRespVO>(`/hrm/performance/result-template/get?id=${id}`)
}

/** 查询绩效结果模板分页 */
export function getPerformanceResultTemplatePage(params: HrmPerformanceResultTemplatePageReqVO) {
  return http.get<PageResult<HrmPerformanceResultTemplateRespVO>>('/hrm/performance/result-template/page', params)
}

/** 查询绩效结果模板精简列表 */
export function getSimplePerformanceResultTemplateList(params?: { status?: number }) {
  return http.get<HrmPerformanceResultTemplateRespVO[]>('/hrm/performance/result-template/simple-list', params)
}

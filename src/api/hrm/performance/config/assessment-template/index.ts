import type { PageParam, PageResult } from '@/http/types'
import type { AssessmentConfig } from '@/api/hrm/performance/assessment'
import { http } from '@/http/http'

/** 绩效考核模板保存 Request VO */
export interface HrmPerformanceAssessmentTemplateSaveReqVO extends AssessmentConfig {
  id?: number // 模板编号
  illustrate?: string // 模板说明
}

/** 绩效考核模板 Response VO */
export interface HrmPerformanceAssessmentTemplateRespVO extends AssessmentConfig {
  id?: number // 模板编号
  illustrate?: string // 模板说明
  dimensionCount?: number // 维度数量
  quotaCount?: number // 指标数量
  status?: number // 状态，参见 CommonStatusEnum 枚举
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** HRM 绩效考核模板分页 Request VO */
export interface HrmPerformanceAssessmentTemplatePageReqVO extends PageParam {
  name?: string // 模板名称，模糊匹配
}

/** 新增绩效考核模板 */
export function createPerformanceAssessmentTemplate(data: HrmPerformanceAssessmentTemplateSaveReqVO) {
  return http.post<number>('/hrm/performance/assessment-template/create', data)
}

/** 更新绩效考核模板 */
export function updatePerformanceAssessmentTemplate(data: HrmPerformanceAssessmentTemplateSaveReqVO) {
  return http.put<boolean>('/hrm/performance/assessment-template/update', data)
}

/** 删除绩效考核模板 */
export function deletePerformanceAssessmentTemplate(id: number) {
  return http.delete<boolean>(`/hrm/performance/assessment-template/delete?id=${id}`)
}

/** 批量删除绩效考核模板 */
export function deletePerformanceAssessmentTemplateList(ids: number[]) {
  return http.delete<boolean>('/hrm/performance/assessment-template/delete-list', undefined, {
    ids: ids.join(','),
  })
}

/** 查询绩效考核模板详情 */
export function getPerformanceAssessmentTemplate(id: number) {
  return http.get<HrmPerformanceAssessmentTemplateRespVO>(`/hrm/performance/assessment-template/get?id=${id}`)
}

/** 查询绩效考核模板分页 */
export function getPerformanceAssessmentTemplatePage(params: HrmPerformanceAssessmentTemplatePageReqVO) {
  return http.get<PageResult<HrmPerformanceAssessmentTemplateRespVO>>('/hrm/performance/assessment-template/page', params)
}

/** 查询绩效考核模板精简列表 */
export function getSimplePerformanceAssessmentTemplateList() {
  return http.get<HrmPerformanceAssessmentTemplateRespVO[]>('/hrm/performance/assessment-template/simple-list')
}

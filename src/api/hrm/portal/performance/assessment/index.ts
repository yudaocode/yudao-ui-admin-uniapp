import type { PageParam, PageResult } from '@/http/types'
import type {
  HrmPerformanceAssessmentQuotaRespVO,
  HrmPerformanceAssessmentQuotaScoreRespVO,
  HrmPerformanceAssessmentRespVO,
  HrmPerformanceProcessRecordRespVO,
} from '@/api/hrm/performance/assessment'
import { http } from '@/http/http'

/** 员工端绩效考核摘要 */
export interface HrmPortalPerformanceAssessmentRespVO {
  id: number // 编号
  planId: number // 绩效计划编号
  name?: string // 绩效计划名称
  status?: number // 考核状态
  stageType?: number // 阶段状态
  score?: number // 得分
  resultLevel?: string // 结果等级
  coefficient?: number // 绩效系数
  resultAuditStatus?: number // 结果审核状态
  resultAuditTime?: Date // 结果审核时间
  resultAuditReason?: string // 结果审核意见
  appealReason?: string // 申诉原因
  appealStatus?: number // 申诉状态
  appealTime?: Date // 申诉处理时间
  appealComment?: string // 申诉处理意见
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  archiveTime?: Date // 归档时间
}

/** 员工端绩效任务数量 */
export interface HrmPortalPerformanceTaskCountRespVO {
  fillPendingCount: number // 待填写指标数量
  fillCompletedCount: number // 已填写指标数量
  targetPendingCount: number // 待确认目标数量
  targetCompletedCount: number // 已确认目标数量
  reviewPendingCount: number // 待评分数量
  reviewCompletedCount: number // 已评分数量
  resultAuditPendingCount: number // 待审核结果数量
  resultAuditCompletedCount: number // 已审核结果数量
  resultConfirmationPendingCount: number // 待确认结果数量
  resultConfirmationCompletedCount: number // 已确认结果数量
  resultConfirmationAppealedCount: number // 已申诉结果数量
  appealPendingCount: number // 待处理申诉数量
  appealCompletedCount: number // 已处理申诉数量
}

/** 员工端绩效确认请求 */
export interface HrmPortalPerformanceConfirmReqVO {
  assessmentId: number // 员工绩效考核编号
  pass: number // 是否通过
  comment?: string // 说明
}

/** 员工端绩效申诉请求 */
export interface HrmPortalPerformanceAppealReqVO {
  assessmentId: number // 员工绩效考核编号
  appealReason: string // 申诉原因
  appealFileUrls?: string[] // 申诉附件地址列表
  reviewStageIds: number[] // 退回评分节点编号列表
}

/** 员工端绩效流程响应 */
export interface HrmPortalPerformanceProcessRespVO {
  id: number // 编号
  nextStageId?: number // 下一运行阶段编号
}

/** 员工端绩效运行阶段处理请求 */
export interface HrmPortalPerformanceHandleStageReqVO {
  assessmentId: number // 员工绩效考核编号
  stageId: number // 运行阶段编号
  pass: number // 是否通过
  comment?: string // 处理意见
  reviewStageIds?: number[] // 退回评分阶段编号列表
}

/** 员工端绩效指标保存 */
export interface HrmPortalPerformanceQuotaSaveReqVO {
  id?: number // 指标编号
  dimensionId?: number // 绩效维度编号
  name?: string // 指标名称
  description?: string // 指标说明
  standard?: string // 标准值
  weight?: number // 指标权重
  scoreType?: number // 分数类型
  targetValue?: string // 目标值
  actualValue?: string // 实际值
  selfScore?: number // 自评分数
  reviewerScore?: number // 评分人得分
  finalScore?: number // 最终得分
  comment?: string // 说明
  sort?: number // 排序
}

/** 员工端绩效评分请求 */
export interface HrmPortalPerformanceScoreReqVO {
  assessmentId: number // 员工绩效考核编号
  reviewStageId: number // 评分阶段编号
  comment?: string // 说明
  selfComment?: string // 自评说明
  reviewerComment?: string // 评分人说明
  quotas: HrmPortalPerformanceQuotaSaveReqVO[] // 指标列表
}

/** 员工端绩效指标填写请求 */
export interface HrmPortalPerformanceFillQuotaReqVO {
  assessmentId: number // 员工绩效考核编号
  quotas: HrmPortalPerformanceQuotaSaveReqVO[] // 指标列表
}

/** 员工端绩效评分预览 */
export interface HrmPortalPerformanceScorePreviewRespVO {
  stageScore?: number // 阶段得分
  stageResultLevel?: string // 阶段结果等级
  cumulativeScore?: number // 当前累计得分
  cumulativeResultLevel?: string // 当前累计结果等级；全部评分阶段完成时返回
  quotaScores?: HrmPerformanceAssessmentQuotaScoreRespVO[] // 本阶段指标得分，完成率指标由后端计算
}

/** 员工端绩效评分驳回请求 */
export interface HrmPortalPerformanceReviewRejectReqVO {
  assessmentId: number // 员工绩效考核编号
  reviewStageId: number // 评分阶段编号
  reason: string // 驳回原因
}

/** HRM 员工端我的绩效分页 Request VO */
export interface HrmPortalPerformanceAssessmentPageReqVO extends PageParam {
  search?: string // 绩效计划名称
  archived: boolean // 是否已归档
}

/** HRM 员工端绩效任务分页 Request VO */
export interface HrmPortalPerformanceTaskPageReqVO extends PageParam {
  search?: string // 绩效计划名称、员工姓名或工号
  stageStatus: number // 阶段处理状态
}

/** 查询我的绩效分页 */
export function getPerformanceAssessmentPage(
  params: HrmPortalPerformanceAssessmentPageReqVO,
) {
  return http.get<PageResult<HrmPortalPerformanceAssessmentRespVO>>(
    '/hrm/portal/performance/assessment/page',
    params,
  )
}

/** 获得我的绩效任务数量 */
export function getPerformanceAssessmentTaskCount(search?: string) {
  return http.get<HrmPortalPerformanceTaskCountRespVO>(
    '/hrm/portal/performance/assessment/task-count',
    { search },
  )
}

/** 查询我的绩效参评详情 */
export function getPerformanceAssessment(id: number, stageId?: number) {
  return http.get<HrmPerformanceAssessmentRespVO>(
    '/hrm/portal/performance/assessment/get',
    { id, stageId },
  )
}

/** 获得我的绩效流程记录列表 */
export function getPerformanceAssessmentProcessRecordList(id: number, stageId?: number) {
  return http.get<HrmPerformanceProcessRecordRespVO[]>(
    '/hrm/portal/performance/assessment/process-record-list',
    { id, stageId },
  )
}

/** 获得我的绩效指标填写任务分页 */
export function getPerformanceAssessmentFillQuotaTaskPage(params: HrmPortalPerformanceTaskPageReqVO) {
  return http.get<PageResult<HrmPerformanceAssessmentRespVO>>(
    '/hrm/portal/performance/assessment/fill-quota-task-page',
    params,
  )
}

/** 获得我的绩效目标确认任务分页 */
export function getPerformanceAssessmentTargetConfirmationTaskPage(params: HrmPortalPerformanceTaskPageReqVO) {
  return http.get<PageResult<HrmPerformanceAssessmentRespVO>>(
    '/hrm/portal/performance/assessment/target-confirmation-task-page',
    params,
  )
}

/** 获得我的绩效评分任务分页 */
export function getPerformanceAssessmentReviewTaskPage(params: HrmPortalPerformanceTaskPageReqVO) {
  return http.get<PageResult<HrmPerformanceAssessmentRespVO>>(
    '/hrm/portal/performance/assessment/review-task-page',
    params,
  )
}

/** 获得我的绩效结果审核任务分页 */
export function getPerformanceAssessmentResultAuditTaskPage(params: HrmPortalPerformanceTaskPageReqVO) {
  return http.get<PageResult<HrmPerformanceAssessmentRespVO>>(
    '/hrm/portal/performance/assessment/result-audit-task-page',
    params,
  )
}

/** 获得我的绩效结果确认任务分页 */
export function getPerformanceAssessmentResultConfirmationTaskPage(params: HrmPortalPerformanceTaskPageReqVO) {
  return http.get<PageResult<HrmPerformanceAssessmentRespVO>>(
    '/hrm/portal/performance/assessment/result-confirmation-task-page',
    params,
  )
}

/** 获得我的绩效申诉处理任务分页 */
export function getPerformanceAssessmentAppealTaskPage(params: HrmPortalPerformanceTaskPageReqVO) {
  return http.get<PageResult<HrmPerformanceAssessmentRespVO>>(
    '/hrm/portal/performance/assessment/appeal-task-page',
    params,
  )
}

/** 填写绩效指标 */
export function fillPerformanceAssessmentQuota(data: HrmPortalPerformanceFillQuotaReqVO) {
  return http.put<boolean>('/hrm/portal/performance/assessment/fill-quota', data)
}

/** 确认绩效目标 */
export function confirmPerformanceAssessmentTarget(data: HrmPortalPerformanceConfirmReqVO) {
  return http.put<boolean>('/hrm/portal/performance/assessment/confirm-target', data)
}

/** 预览绩效评分结果 */
export function previewPerformanceAssessmentScore(data: HrmPortalPerformanceScoreReqVO) {
  return http.post<HrmPortalPerformanceScorePreviewRespVO>(
    '/hrm/portal/performance/assessment/score-preview',
    data,
  )
}

/** 提交绩效评分 */
export function scorePerformanceAssessment(data: HrmPortalPerformanceScoreReqVO) {
  return http.put<HrmPortalPerformanceProcessRespVO>('/hrm/portal/performance/assessment/score', data)
}

/** 驳回绩效评分阶段 */
export function rejectPerformanceAssessmentReviewStage(
  data: HrmPortalPerformanceReviewRejectReqVO,
) {
  return http.put<boolean>('/hrm/portal/performance/assessment/reject-review-stage', data)
}

/** 处理绩效结果审核 */
export function handlePerformanceAssessmentResultAudit(
  data: HrmPortalPerformanceHandleStageReqVO,
) {
  return http.put<boolean>('/hrm/portal/performance/assessment/handle-result-audit', data)
}

/** 确认绩效结果 */
export function confirmPerformanceAssessmentResult(data: HrmPortalPerformanceConfirmReqVO) {
  return http.put<boolean>('/hrm/portal/performance/assessment/confirm-result', data)
}

/** 提交绩效申诉 */
export function submitPerformanceAssessmentAppeal(data: HrmPortalPerformanceAppealReqVO) {
  return http.put<HrmPortalPerformanceProcessRespVO>(
    '/hrm/portal/performance/assessment/submit-appeal',
    data,
  )
}

/** 处理绩效申诉 */
export function handlePerformanceAssessmentAppeal(data: HrmPortalPerformanceHandleStageReqVO) {
  return http.put<boolean>('/hrm/portal/performance/assessment/handle-appeal', data)
}

export type { HrmPerformanceAssessmentQuotaRespVO, HrmPerformanceAssessmentRespVO, HrmPerformanceProcessRecordRespVO }

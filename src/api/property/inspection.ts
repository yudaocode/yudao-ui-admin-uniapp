import type { EmployeeCandidate, PropertyContext, PropertyProject } from './common'
import { http } from '@/http/http'
import {
  getPropertyContext,
  getSelectedProjectId,
  projectHeader,
  propertyCommandKey,
  setSelectedProjectId,
} from './common'

export type { EmployeeCandidate, PropertyContext, PropertyProject }
export { getPropertyContext, getSelectedProjectId, propertyCommandKey, setSelectedProjectId }

export type InspectionStatus = 'ACTIVE' | 'INACTIVE'
export type InspectionFrequencyType = 'DAILY' | 'MONTHLY' | 'WEEKLY'
export type InspectionItemInputType
  = | 'BOOLEAN'
    | 'MULTI_SELECT'
    | 'NUMBER'
    | 'SELECT'
    | 'TEXT'
export type InspectionVerifyMethod = 'GPS' | 'NFC' | 'PHOTO' | 'QR_CODE'
export type InspectionTaskStatus
  = | 'COMPLETED'
    | 'IN_PROGRESS'
    | 'MISSED'
    | 'PENDING'
    | 'PENDING_REVIEW'
export type InspectionReviewStatus
  = | 'APPROVED'
    | 'NONE'
    | 'PENDING'
    | 'REJECTED'

export interface InspectionItem {
  id: string
  itemCode: string
  name: string
  inputType: InspectionItemInputType
  minVal?: null | number | string
  maxVal?: null | number | string
  unit?: null | string
  optionsJson?: null | string
  photoRequired: boolean
  status: InspectionStatus
  remark?: null | string
  createTime?: string
}

export interface ResultItemRecord {
  itemId: string
  itemName: string
  inputType: InspectionItemInputType | string
  itemResult: 'ABNORMAL' | 'NORMAL' | string
  recordedValue?: null | number | string
  unit?: null | string
  textValue?: null | string
  attachmentIds: string[]
  outOfRange: boolean
}

export interface TaskPoint {
  pointId: string
  pointCode: string
  pointName: string
  location: string
  sortNo: number
  typeId?: null | string
  typeName?: null | string
  verifyMethod: InspectionVerifyMethod
  qrCode?: null | string
  nfcTagId?: null | string
  minPhotoCount: number
  gpsLat?: null | number | string
  gpsLng?: null | number | string
  gpsRadius?: null | number
  resultId: null | string
  result: 'EXCEPTION' | 'NORMAL' | null
  description: null | string
  attachmentIds: string[]
  verifyCode?: null | string
  verifiedAt?: null | string
  manualOverride: boolean
  occurredAt?: null | string
  workOrderId: null | string
  workOrderNo: null | string
  workOrderStatus?: null | string
  effectiveItems: InspectionItem[]
  resultItems: ResultItemRecord[]
}

export interface InspectionTask {
  id: string
  taskNo: string
  planId: string
  planNo: string
  planName: string
  periodKey: string
  periodStart: string
  windowLabel?: null | string
  windowStartAt?: null | string
  dueAt: string
  assigneeId: string
  assigneeName: null | string
  requireSequence: boolean
  reviewRequired: boolean
  reviewerId?: null | string
  reviewerName?: null | string
  status: InspectionTaskStatus | string
  reviewStatus: InspectionReviewStatus | string
  reviewedBy?: null | string
  reviewedByName?: null | string
  reviewedAt?: null | string
  reviewRemark?: null | string
  totalPoints: number
  completedPoints: number
  exceptionCount: number
  overdue: boolean
  mine: boolean
  canReview: boolean
  canTransfer: boolean
  startedAt: null | string
  completedAt: null | string
  missedAt: null | string
  createdAt: string
  points: TaskPoint[]
}

export interface InspectionTaskPage {
  list: InspectionTask[]
  total: number
  pageNo: number
  pageSize: number
  assigneeFilter: string
  canExecute: boolean
  canManage: boolean
  executorCandidates: EmployeeCandidate[]
  workOrderExecutorCandidates: EmployeeCandidate[]
}

export interface ResultItemSubmission {
  itemId: string
  itemResult?: 'ABNORMAL' | 'NORMAL'
  recordedValue?: number
  textValue?: string
  attachmentIds?: string[]
}

export interface ResultSubmission {
  pointId: string
  result: 'EXCEPTION' | 'NORMAL'
  description?: string
  attachmentIds?: string[]
  verifyCode?: string
  verifyLat?: number
  verifyLng?: number
  items?: ResultItemSubmission[]
}

export interface ResultInput {
  results: ResultSubmission[]
  manualOverride?: boolean
  overrideReason?: string
}

export interface ConvertResult {
  created: boolean
  resultId: string
  workOrder: {
    id: string
    workOrderNo: string
    status: string
  }
}

export function getInspectionTasks(
  projectId: string,
  params: {
    assigneeId?: string
    assigneeMode?: 'ALL' | 'MINE'
    pageNo: number
    pageSize: number
    planId?: string
    status?: string
  },
) {
  return http.get<InspectionTaskPage>(
    '/property/v1/inspection-tasks',
    params,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

export function submitInspectionResults(
  projectId: string,
  taskId: string,
  data: ResultInput,
  key: string,
) {
  return http.post<InspectionTask>(
    `/property/v1/inspection-tasks/${taskId}/results`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export function transferInspectionTask(
  projectId: string,
  taskId: string,
  data: { reason: string, toAssigneeId: string },
  key: string,
) {
  return http.post<InspectionTask>(
    `/property/v1/inspection-tasks/${taskId}/transfer`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export function reviewInspectionTask(
  projectId: string,
  taskId: string,
  data: { approved: boolean, remark?: string },
  key: string,
) {
  return http.post<InspectionTask>(
    `/property/v1/inspection-tasks/${taskId}/review`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export function convertInspectionResult(
  projectId: string,
  resultId: string,
  data: { assigneeId: string, dueAt?: string, remark?: string },
  key: string,
) {
  return http.post<ConvertResult>(
    `/property/v1/inspection-results/${resultId}/convert-to-work-order`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export const inspectionTaskStatusNames: Record<string, string> = {
  PENDING: '待执行',
  IN_PROGRESS: '执行中',
  PENDING_REVIEW: '待审核',
  COMPLETED: '已完成',
  MISSED: '漏检',
}

export const verifyMethodNames: Record<string, string> = {
  QR_CODE: '二维码打卡',
  PHOTO: '拍照核验',
  NFC: 'NFC感应',
  GPS: 'GPS定位',
}

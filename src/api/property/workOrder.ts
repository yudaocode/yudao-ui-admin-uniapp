import type { EmployeeCandidate } from './common'
import { http } from '@/http/http'
import { projectHeader } from './common'

export type WorkOrderStatus
  = | 'ACCEPTED'
    | 'CANCELLED'
    | 'COMPLETED'
    | 'DISPATCHED'
    | 'IN_PROGRESS'
    | 'PAUSED'
    | 'PENDING'
    | 'PENDING_ACCEPTANCE'
    | 'RETURNED'

export type WorkOrderViewScope = 'ACCEPT' | 'ALL' | 'MINE' | 'OVERDUE' | 'UNASSIGNED'

export interface MaterialView {
  name: string
  quantity: number | string
  unit?: string | null
  unitPrice?: number | string | null
  amount?: number | string | null
}

export interface MaterialInput {
  name: string
  quantity: number
  unit?: string
  unitPrice?: number
}

export interface WorkOrderView {
  id: string
  projectId: string
  workOrderNo: string
  type: string
  title: string
  description?: string | null
  serviceRequestId?: string | null
  requestNo?: string | null
  houseCode?: string | null
  pointName?: string | null
  assigneeId?: string | null
  assigneeName?: string | null
  status: WorkOrderStatus | string
  dueAt?: string | null
  acceptedAt?: string | null
  startedAt?: string | null
  completedAt?: string | null
  pausedSeconds: number
  refuseCount: number
  resultNote?: string | null
  laborMinutes?: number | null
  laborCost?: number | string | null
  materialCost?: number | string | null
  materials: MaterialView[]
  photos: string[]
  sourceType: string
  sourceId?: string | null
  version: number
  overdue: boolean
  createdAt?: string | null
  allowedActions: string[]
}

export interface WorkOrderSummary {
  mine: number
  acceptance: number
  unassigned: number
  overdue: number
  total: number
}

export interface WorkOrderPage {
  list: WorkOrderView[]
  total: number
  pageNo: number
  pageSize: number
  canExecute: boolean
  canAccept: boolean
  canDispatch: boolean
  summary: WorkOrderSummary
  assignees: EmployeeCandidate[]
}

export interface WorkOrderActionView {
  actionSeq: number
  action: string
  fromStatus?: string | null
  toStatus?: string | null
  operatorName?: string | null
  reason?: string | null
  remark?: string | null
  occurredAt?: string | null
}

export interface WorkOrderAcceptanceView {
  roundNo: number
  result: string
  comment?: string | null
  acceptedByName?: string | null
  acceptedAt?: string | null
}

export interface RequestBrief {
  id: string
  requestNo: string
  category: string
  title: string
  status: string
  slaDueAt?: string | null
  requesterName?: string | null
  houseCode?: string | null
}

export interface WorkOrderDetail {
  workOrder: WorkOrderView
  actions: WorkOrderActionView[]
  acceptances: WorkOrderAcceptanceView[]
  serviceRequest?: RequestBrief | null
  allowedActions: string[]
  assigneeCandidates: EmployeeCandidate[]
}

export interface ActionInput {
  expectedVersion: number
  action: 'ACK' | 'ASSIGN' | 'CANCEL' | 'PAUSE' | 'REFUSE' | 'RESUME' | 'START' | 'SUBMIT' | 'TRANSFER'
  assigneeId?: number
  reason?: string
  remark?: string
  laborMinutes?: number
  laborCost?: number
  materialCost?: number
  materials?: MaterialInput[]
  photos?: string[]
}

export interface ActionResult {
  workOrderId: string
  status: string
  version: number
}

export interface AcceptanceInput {
  expectedVersion: number
  result: 'PASS' | 'REJECT'
  comment: string
}

export function getWorkOrders(
  projectId: string,
  params: {
    pageNo: number
    pageSize: number
    view?: WorkOrderViewScope
    status?: string
    workOrderNo?: string
    title?: string
    houseCode?: string
    overdue?: boolean
  },
) {
  return http.get<WorkOrderPage>(
    '/property/v1/work-orders',
    params,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

export function getWorkOrderDetail(projectId: string, id: string) {
  return http.get<WorkOrderDetail>(
    `/property/v1/work-orders/${id}`,
    undefined,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

export function actOnWorkOrder(
  projectId: string,
  id: string,
  data: ActionInput,
  key: string,
) {
  return http.post<ActionResult>(
    `/property/v1/work-orders/${id}/actions`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export function acceptWorkOrder(
  projectId: string,
  id: string,
  data: AcceptanceInput,
  key: string,
) {
  return http.post<ActionResult>(
    `/property/v1/work-orders/${id}/acceptance`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export const WORK_ORDER_STATUS_NAMES: Record<string, string> = {
  PENDING: '待派单',
  DISPATCHED: '待接单',
  ACCEPTED: '已接单',
  IN_PROGRESS: '处理中',
  PAUSED: '已暂停',
  PENDING_ACCEPTANCE: '待验收',
  RETURNED: '退回处理',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
}

export const WORK_ORDER_TYPE_NAMES: Record<string, string> = {
  REPAIR: '报修工单',
  COMPLAINT: '投诉处理',
  CONSULTATION: '咨询处理',
  COMPLAINT_HANDLE: '投诉处理',
  INSPECTION_FIX: '巡检整改',
  ALARM_FOLLOWUP: '告警跟进',
}

export const WORK_ORDER_ACTION_NAMES: Record<string, string> = {
  ACK: '接单',
  START: '开始处理',
  PAUSE: '暂停',
  RESUME: '恢复处理',
  SUBMIT: '提交验收',
  TRANSFER: '转派',
  ASSIGN: '派单',
  REFUSE: '退回',
  CANCEL: '取消',
  ACCEPT: '验收通过',
  REJECT: '驳回重修',
}

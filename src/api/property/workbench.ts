import { http } from '@/http/http'
import { projectHeader } from './common'

export interface WorkbenchOwner {
  id: string
  name: string
}

export interface WorkbenchItem {
  sourceType: string
  sourceId: string
  projectId: string
  projectName: string
  title: string
  owner?: WorkbenchOwner | null
  dueAt?: string | null
  severity: 'HIGH' | 'LOW' | 'NORMAL' | string
  amount?: string | null
}

export interface WorkbenchTodos {
  list: WorkbenchItem[]
  total: number
}

export interface ServiceRequestPage {
  list: Array<{
    id: string
    requestNo: string
    title: string
    status: string
    houseCode?: string | null
    slaDueAt?: string | null
  }>
  total: number
  pageNo: number
  pageSize: number
}

export function getFinanceTodos() {
  return http.get<WorkbenchTodos>('/property/v1/workbench/finance-todos', undefined, undefined, {
    hideErrorToast: true,
  })
}

export function getButlerTodos() {
  return http.get<WorkbenchTodos>('/property/v1/workbench/butler-todos', undefined, undefined, {
    hideErrorToast: true,
  })
}

export function getServiceRequests(
  projectId: string,
  params: { pageNo: number, pageSize: number, status?: string },
) {
  return http.get<ServiceRequestPage>(
    '/property/v1/service-requests',
    params,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

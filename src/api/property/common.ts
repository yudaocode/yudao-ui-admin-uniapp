import { http } from '@/http/http'

export interface PropertyProject {
  id: string
  projectCode: string
  name: string
  deptId: string
  deptName: string
  address: string
  status: string
}

export interface PropertyContext {
  employee: {
    deptId: string
    deptName?: string
    id: string
    nickname: string
    username?: string
  }
  tenantId: string
  projects: PropertyProject[]
  roles: string[]
  features: string[]
}

export interface EmployeeCandidate {
  id: string
  name: string
}

const PROJECT_STORAGE_KEY = 'property:selected-project-id'

export function getSelectedProjectId(): string {
  try {
    return (uni.getStorageSync(PROJECT_STORAGE_KEY) as string) || ''
  } catch {
    return ''
  }
}

export function setSelectedProjectId(projectId: string) {
  try {
    uni.setStorageSync(PROJECT_STORAGE_KEY, projectId)
  } catch { /* 忽略存储失败 */ }
}

export function propertyCommandKey(): string {
  return `uni-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function projectHeader(projectId: string, key?: string): Record<string, string> {
  const header: Record<string, string> = {
    'X-Project-Id': projectId,
  }
  if (key) {
    header['Idempotency-Key'] = key
  }
  return header
}

export function getPropertyContext() {
  return http.get<PropertyContext>('/property/v1/me/context', undefined, undefined, {
    hideErrorToast: true,
  })
}

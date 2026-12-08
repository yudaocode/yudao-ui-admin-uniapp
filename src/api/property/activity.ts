import { http } from '@/http/http'
import { projectHeader } from './common'

export type ActivityType = 'COMMUNITY' | 'CULTURE' | 'FAMILY' | 'OTHER' | 'SERVICE'
export type ActivityStatus = 'DRAFT' | 'ENDED' | 'PUBLISHED'

export interface ActivityItem {
  id: string
  projectId: string
  title: string
  activityType: ActivityType | string
  description?: string | null
  location?: string | null
  coverImage?: string | null
  startAt: string
  endAt: string
  signInCode?: string | null
  status: ActivityStatus | string
  signInCount: number
  createdByName?: string | null
  updatedByName?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  version: number
}

export interface ActivityPage {
  list: ActivityItem[]
  total: number
  pageNo: number
  pageSize: number
  canManage: boolean
}

export interface ActivityInput {
  title: string
  activityType: ActivityType
  description?: string
  location?: string
  coverImage?: string
  startAt: string
  endAt: string
}

export interface ActivityUpdateInput extends ActivityInput {
  expectedVersion: number
}

export function getActivities(
  projectId: string,
  params: {
    pageNo: number
    pageSize: number
    status?: ActivityStatus
    title?: string
  },
) {
  return http.get<ActivityPage>(
    '/property/v1/activities',
    params,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

export function createActivity(
  projectId: string,
  data: ActivityInput,
  key: string,
) {
  return http.post<ActivityItem>(
    '/property/v1/activities',
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export function updateActivity(
  projectId: string,
  id: string,
  data: ActivityUpdateInput,
  key: string,
) {
  return http.put<ActivityItem>(
    `/property/v1/activities/${id}`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export function changeActivityStatus(
  projectId: string,
  id: string,
  data: { action: 'END' | 'PUBLISH', expectedVersion: number },
  key: string,
) {
  return http.put<ActivityItem>(
    `/property/v1/activities/${id}/status`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export const ACTIVITY_TYPE_NAMES: Record<ActivityType, string> = {
  COMMUNITY: '社区活动',
  CULTURE: '文化交流',
  SERVICE: '便民服务',
  FAMILY: '亲子家庭',
  OTHER: '其他活动',
}

export const ACTIVITY_STATUS_NAMES: Record<string, string> = {
  DRAFT: '草稿',
  PUBLISHED: '已发布',
  ENDED: '已结束',
}

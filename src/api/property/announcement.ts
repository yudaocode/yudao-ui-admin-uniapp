import { http } from '@/http/http'
import { projectHeader } from './common'

export type AnnouncementStatus = 'DRAFT' | 'PUBLISHED' | 'STOPPED'

export interface AnnouncementView {
  id: string
  projectId: string
  title: string
  content: string
  images: string[]
  status: AnnouncementStatus | string
  publishAt?: string | null
  expireAt?: string | null
  expired: boolean
  createdBy?: string | null
  createdByName?: string | null
  updatedByName?: string | null
  createdAt?: string | null
  updatedAt?: string | null
  version: number
}

export interface AnnouncementPage {
  list: AnnouncementView[]
  total: number
  pageNo: number
  pageSize: number
}

export interface AnnouncementInput {
  title: string
  content: string
  expireAt?: string
  images?: string[]
}

export interface AnnouncementUpdateInput extends AnnouncementInput {
  expectedVersion: number
}

export function getAnnouncements(
  projectId: string,
  params: {
    pageNo: number
    pageSize: number
    status?: AnnouncementStatus
    keyword?: string
  },
) {
  return http.get<AnnouncementPage>(
    '/property/v1/announcements',
    params,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

export function createAnnouncement(
  projectId: string,
  data: AnnouncementInput,
  key: string,
) {
  return http.post<AnnouncementView>(
    '/property/v1/announcements',
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export function updateAnnouncement(
  projectId: string,
  id: string,
  data: AnnouncementUpdateInput,
  key: string,
) {
  return http.put<AnnouncementView>(
    `/property/v1/announcements/${id}`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export function publishAnnouncement(
  projectId: string,
  id: string,
  data: { action: 'PUBLISH' | 'STOP', expectedVersion: number },
  key: string,
) {
  return http.post<AnnouncementView>(
    `/property/v1/announcements/${id}/publish`,
    data,
    undefined,
    projectHeader(projectId, key),
  )
}

export const ANNOUNCEMENT_STATUS_NAMES: Record<string, string> = {
  DRAFT: '草稿',
  PUBLISHED: '已发布',
  STOPPED: '已停用',
}

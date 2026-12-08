import type { StaffRole } from '../store'

export type TabAction = 'activity' | 'announcement' | 'finance' | 'home' | 'inspection' | 'message' | 'mine' | 'orders'

export interface RoleApp {
  icon: string
  name: string
  url: string
}

export interface RoleTab {
  icon: string
  label: string
  action: TabAction
  url?: string
}

export interface RoleConfig {
  key: StaffRole
  scopeSubtitle: string
  roleBadge: string
  appsGrid: 'four' | 'three'
  apps: RoleApp[]
  tabs: RoleTab[]
}

export const ROLE_HOME_PATH = '/pages-property/home/index'

const sharedTabs = {
  home: { icon: 'i-lucide-layout-grid', label: '工作台', action: 'home', url: ROLE_HOME_PATH } satisfies RoleTab,
  ordersAll: { icon: 'i-lucide-clipboard-list', label: '工单', action: 'orders', url: '/pages-property/orders/index?view=ALL' } satisfies RoleTab,
  ordersMine: { icon: 'i-lucide-clipboard-list', label: '工单', action: 'orders', url: '/pages-property/orders/index?view=MINE' } satisfies RoleTab,
  inspectionAll: { icon: 'i-lucide-scan-line', label: '巡检', action: 'inspection', url: '/pages-property/inspection/index?mode=ALL' } satisfies RoleTab,
  inspectionMine: { icon: 'i-lucide-scan-line', label: '巡检', action: 'inspection', url: '/pages-property/inspection/index?mode=MINE' } satisfies RoleTab,
  finance: { icon: 'i-lucide-wallet', label: '收费', action: 'finance', url: '/pages-property/finance/index' } satisfies RoleTab,
  announcement: { icon: 'i-lucide-megaphone', label: '公告', action: 'announcement', url: '/pages-property/announcement/index' } satisfies RoleTab,
  message: { icon: 'i-lucide-message-square', label: '消息', action: 'message' } satisfies RoleTab,
  mine: { icon: 'i-lucide-user', label: '我的', action: 'mine' } satisfies RoleTab,
}

export function defaultOrdersViewForRole(role: StaffRole): 'ALL' | 'MINE' {
  return role === 'manager' || role === 'concierge' || role === 'finance' ? 'ALL' : 'MINE'
}

export function defaultInspectionModeForRole(role: StaffRole): 'ALL' | 'MINE' {
  return role === 'manager' ? 'ALL' : 'MINE'
}

export const ROLE_CONFIGS: Record<StaffRole, RoleConfig> = {
  manager: {
    key: 'manager',
    scopeSubtitle: '团队管理 · 项目全域',
    roleBadge: '物业主管',
    appsGrid: 'four',
    apps: [
      { icon: 'i-lucide-clipboard-list', name: '团队工单', url: '/pages-property/orders/index?view=ALL' },
      { icon: 'i-lucide-scan-line', name: '巡检概览', url: '/pages-property/inspection/index?mode=ALL' },
      { icon: 'i-lucide-wallet', name: '收费概览', url: '/pages-property/finance/index' },
      { icon: 'i-lucide-megaphone', name: '公告管理', url: '/pages-property/announcement/index' },
    ],
    tabs: [sharedTabs.home, sharedTabs.ordersAll, sharedTabs.inspectionAll, sharedTabs.message, sharedTabs.mine],
  },
  concierge: {
    key: 'concierge',
    scopeSubtitle: '住户服务 · 社区运营',
    roleBadge: '客服管家',
    appsGrid: 'four',
    apps: [
      { icon: 'i-lucide-megaphone', name: '公告管理', url: '/pages-property/announcement/index' },
      { icon: 'i-lucide-calendar-days', name: '活动管理', url: '/pages-property/activity/index' },
      { icon: 'i-lucide-clipboard-list', name: '工单跟进', url: '/pages-property/orders/index?view=ALL' },
      { icon: 'i-lucide-wallet', name: '房屋收费', url: '/pages-property/finance/index' },
    ],
    tabs: [sharedTabs.home, sharedTabs.announcement, sharedTabs.ordersAll, sharedTabs.message, sharedTabs.mine],
  },
  finance: {
    key: 'finance',
    scopeSubtitle: '收费台 · 账单核销',
    roleBadge: '财务收费',
    appsGrid: 'three',
    apps: [
      { icon: 'i-lucide-wallet', name: '房屋收款', url: '/pages-property/finance/index?tab=collect' },
      { icon: 'i-lucide-receipt-text', name: '收款记录', url: '/pages-property/finance/index?tab=receipts' },
      { icon: 'i-lucide-clipboard-list', name: '工单查看', url: '/pages-property/orders/index?view=ALL' },
    ],
    tabs: [sharedTabs.home, sharedTabs.finance, sharedTabs.message, sharedTabs.mine],
  },
  engineer: {
    key: 'engineer',
    scopeSubtitle: '工程维修 · 现场巡检',
    roleBadge: '工程维修',
    appsGrid: 'three',
    apps: [
      { icon: 'i-lucide-clipboard-list', name: '我的工单', url: '/pages-property/orders/index?view=MINE' },
      { icon: 'i-lucide-wrench', name: '处理回填', url: '/pages-property/handle/index' },
      { icon: 'i-lucide-scan-line', name: '设备巡检', url: '/pages-property/inspection/index?mode=MINE' },
    ],
    tabs: [sharedTabs.home, sharedTabs.ordersMine, sharedTabs.inspectionMine, sharedTabs.message, sharedTabs.mine],
  },
  security: {
    key: 'security',
    scopeSubtitle: '秩序巡查 · 现场处置',
    roleBadge: '秩序安保',
    appsGrid: 'three',
    apps: [
      { icon: 'i-lucide-scan-line', name: '巡检打卡', url: '/pages-property/inspection/index?mode=MINE' },
      { icon: 'i-lucide-clipboard-list', name: '我的工单', url: '/pages-property/orders/index?view=MINE' },
      { icon: 'i-lucide-wrench', name: '处理回填', url: '/pages-property/handle/index' },
    ],
    tabs: [sharedTabs.home, sharedTabs.inspectionMine, sharedTabs.ordersMine, sharedTabs.message, sharedTabs.mine],
  },
  cleaning: {
    key: 'cleaning',
    scopeSubtitle: '保洁绿化 · 作业巡查',
    roleBadge: '保洁绿化',
    appsGrid: 'three',
    apps: [
      { icon: 'i-lucide-clipboard-list', name: '我的工单', url: '/pages-property/orders/index?view=MINE' },
      { icon: 'i-lucide-wrench', name: '处理回填', url: '/pages-property/handle/index' },
      { icon: 'i-lucide-scan-line', name: '点位巡检', url: '/pages-property/inspection/index?mode=MINE' },
    ],
    tabs: [sharedTabs.home, sharedTabs.ordersMine, sharedTabs.inspectionMine, sharedTabs.message, sharedTabs.mine],
  },
}

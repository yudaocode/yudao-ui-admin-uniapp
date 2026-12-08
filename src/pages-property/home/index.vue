<script lang="ts" setup>
import type { ActivityItem } from '@/api/property/activity'
import type { AnnouncementView } from '@/api/property/announcement'
import type { HouseArPage } from '@/api/property/finance'
import type { InspectionTask } from '@/api/property/inspection'
import type { WorkbenchTodos } from '@/api/property/workbench'
import type { WorkOrderPage, WorkOrderView } from '@/api/property/workOrder'
import dayjs from 'dayjs'
import { computed, ref } from 'vue'
import { getActivities } from '@/api/property/activity'
import { getAnnouncements } from '@/api/property/announcement'
import { getHouseArPage } from '@/api/property/finance'
import { getInspectionTasks, inspectionTaskStatusNames } from '@/api/property/inspection'
import { getButlerTodos, getFinanceTodos, getServiceRequests } from '@/api/property/workbench'
import { getWorkOrders, WORK_ORDER_STATUS_NAMES } from '@/api/property/workOrder'
import { getUnreadNotifyMessageCount, getUnreadNotifyMessageList } from '@/api/system/notify/message'
import { toLoginPage } from '@/utils/toLoginPage'
import StaffTabbar from '../components/staff-tabbar.vue'
import { usePropertyContext } from '../composables/usePropertyContext'
import { ROLE_CONFIGS } from '../config/roles'
import { currentRole, setCurrentRole } from '../store'
import type { StaffRole } from '../store'

defineOptions({ name: 'PropertyStaffHome' })

definePage({
  excludeLoginPath: true,
  style: {
    navigationBarTitleText: '物业工作台',
    navigationBarBackgroundColor: '#FFFFFF',
    navigationBarTextStyle: 'black',
    backgroundColor: '#F5F7FA',
  },
})

interface MetricCard {
  value: string
  label: string
  tone?: 'amber' | 'red'
}

interface FocusCardData {
  eyebrow: string
  pillText: string
  pillTone: 'amber' | 'cobalt' | 'gray' | 'red'
  title: string
  detail: string
  deadline: string
  action?: string
  url?: string
}

interface NextTaskData {
  title: string
  detail: string
  action?: string
  url?: string
}

const {
  tokenStore,
  ctxLoading,
  ctxError,
  employeeName,
  deptName,
  projects,
  projectId,
  activeProject,
  loadContext,
  pickProject,
} = usePropertyContext()

const config = computed(() => ROLE_CONFIGS[currentRole.value])
const loadingData = ref(false)
const dataError = ref('')

const metrics = ref<MetricCard[]>([
  { value: '—', label: '待办统计' },
  { value: '—', label: '紧急事项' },
  { value: '—', label: '完成进度' },
])
const focusCard = ref<FocusCardData | null>(null)
const nextTask = ref<NextTaskData | null>(null)
const unreadCount = ref(0)
const latestMessage = ref('暂无未读站内消息')

function timeGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12)
    return '上午好'
  if (hour < 18)
    return '下午好'
  return '晚上好'
}

function formatDue(value?: null | string): string {
  return value ? dayjs(value).format('MM-DD HH:mm') : '未设定时限'
}

function isOpenOrder(wo: WorkOrderView): boolean {
  return !['COMPLETED', 'CANCELLED'].includes(wo.status)
}

function isOpenTask(t: InspectionTask): boolean {
  return ['PENDING', 'IN_PROGRESS', 'PENDING_REVIEW'].includes(t.status)
}

async function safeCall<T>(fn: () => Promise<T>): Promise<{ data: T | null, failed: boolean }> {
  try {
    return { data: await fn(), failed: false }
  } catch {
    return { data: null, failed: true }
  }
}

function buildWorkOrderFocus(eyebrow: string, wo: WorkOrderView): FocusCardData {
  const location = [wo.houseCode, wo.pointName].filter(Boolean).join(' · ') || '公共区域'
  const handler = wo.assigneeName ? ` · ${wo.assigneeName}` : ''
  return {
    eyebrow,
    pillText: WORK_ORDER_STATUS_NAMES[wo.status] || wo.status,
    pillTone: wo.overdue ? 'red' : wo.status === 'IN_PROGRESS' ? 'cobalt' : 'amber',
    title: wo.title,
    detail: `${wo.workOrderNo} · ${location}${handler}`,
    deadline: wo.dueAt ? `截止 ${formatDue(wo.dueAt)}${wo.overdue ? ' (已超时)' : ''}` : '请及时跟进处置',
    action: wo.allowedActions?.includes('SUBMIT') ? '处理回填' : '查看详情',
    url: `/pages-property/handle/index?id=${wo.id}`,
  }
}

function buildInspectionNext(task: InspectionTask): NextTaskData {
  return {
    title: task.planName,
    detail: `已检 ${task.completedPoints}/${task.totalPoints} 点位 · ${inspectionTaskStatusNames[task.status] || task.status}`,
    action: '去巡检',
    url: '/pages-property/inspection/index',
  }
}

async function loadRoleDashboard() {
  if (!projectId.value)
    return
  loadingData.value = true
  dataError.value = ''

  const role = currentRole.value
  const pid = projectId.value
  let anyFailed = false

  // 加载未读消息（所有岗位共用，失败不阻塞主视图）
  const [unreadRes, msgListRes] = await Promise.all([
    safeCall(() => getUnreadNotifyMessageCount()),
    safeCall(() => getUnreadNotifyMessageList()),
  ])
  unreadCount.value = typeof unreadRes.data === 'number' ? unreadRes.data : 0
  if (msgListRes.data && msgListRes.data.length > 0) {
    latestMessage.value = msgListRes.data[0]!.templateContent || '您有新的系统消息'
  } else {
    latestMessage.value = unreadCount.value > 0 ? `您有 ${unreadCount.value} 条未读消息` : '暂无未读站内消息'
  }

  if (role === 'manager') {
    const [woRes, inspAllRes, inspDoneRes] = await Promise.all([
      safeCall(() => getWorkOrders(pid, { pageNo: 1, pageSize: 10, view: 'ALL' })),
      safeCall(() => getInspectionTasks(pid, { assigneeMode: 'ALL', pageNo: 1, pageSize: 20 })),
      safeCall(() => getInspectionTasks(pid, { assigneeMode: 'ALL', status: 'COMPLETED', pageNo: 1, pageSize: 1 })),
    ])
    anyFailed = woRes.failed || inspAllRes.failed || inspDoneRes.failed
    const woPage: WorkOrderPage | null = woRes.data
    const tasks = inspAllRes.data?.list ?? []
    const totalTasks = inspAllRes.data?.total ?? 0
    const completedTotal = inspDoneRes.data?.total ?? 0
    const rate = totalTasks > 0 ? `${Math.round((completedTotal / totalTasks) * 100)}%` : '0%'

    metrics.value = [
      { value: woPage ? String(woPage.summary.total) : '—', label: '项目工单' },
      { value: woPage ? String(woPage.summary.overdue) : '—', label: '超时工单', tone: 'amber' },
      { value: inspAllRes.data && inspDoneRes.data ? rate : '—', label: '巡检完成率' },
    ]

    const openOrders = (woPage?.list ?? []).filter(isOpenOrder)
    const priorityWo = openOrders.find(o => o.overdue) ?? openOrders[0]
    focusCard.value = priorityWo
      ? buildWorkOrderFocus('优先督办', priorityWo)
      : {
          eyebrow: '优先督办',
          pillText: '状态良好',
          pillTone: 'cobalt',
          title: '暂无待督办的紧急工单',
          detail: '当前项目工单队列平稳，可点击进入工单列表查看全部记录',
          deadline: '点击查看全部团队工单',
          action: '查看工单',
          url: '/pages-property/orders/index?view=ALL',
        }

    const openTask = tasks.find(isOpenTask)
    nextTask.value = openTask
      ? buildInspectionNext(openTask)
      : {
          title: '巡检计划队列',
          detail: tasks.length > 0 ? '当前周期巡检任务已全部处理' : '当前项目暂无巡检任务',
          action: '巡检概览',
          url: '/pages-property/inspection/index?mode=ALL',
        }
  } else if (role === 'concierge') {
    const [pendingReqRes, procReqRes, butlerRes, annRes, actRes] = await Promise.all([
      safeCall(() => getServiceRequests(pid, { pageNo: 1, pageSize: 1, status: 'PENDING_ACCEPT' })),
      safeCall(() => getServiceRequests(pid, { pageNo: 1, pageSize: 1, status: 'PROCESSING' })),
      safeCall(() => getButlerTodos()),
      safeCall(() => getAnnouncements(pid, { pageNo: 1, pageSize: 5 })),
      safeCall(() => getActivities(pid, { pageNo: 1, pageSize: 5 })),
    ])
    anyFailed = pendingReqRes.failed || procReqRes.failed || butlerRes.failed || annRes.failed || actRes.failed
    const butlerData: WorkbenchTodos | null = butlerRes.data

    metrics.value = [
      { value: pendingReqRes.data ? String(pendingReqRes.data.total) : '—', label: '待受理诉求', tone: 'amber' },
      { value: procReqRes.data ? String(procReqRes.data.total) : '—', label: '处理中诉求' },
      { value: butlerData ? String(butlerData.total) : '—', label: '管家待办' },
    ]

    const firstTodo = butlerData?.list?.[0]
    const draftAnn: AnnouncementView | undefined = annRes.data?.list?.find(a => a.status === 'DRAFT') ?? annRes.data?.list?.[0]
    if (firstTodo) {
      focusCard.value = {
        eyebrow: '管家优先待办',
        pillText: firstTodo.severity === 'HIGH' ? '紧急' : '跟进中',
        pillTone: firstTodo.severity === 'HIGH' ? 'red' : 'amber',
        title: firstTodo.title,
        detail: `${firstTodo.projectName}${firstTodo.owner ? ` · ${firstTodo.owner.name}` : ''}`,
        deadline: `到期 ${formatDue(firstTodo.dueAt)}`,
        action: '查看工单',
        url: '/pages-property/orders/index?view=ALL',
      }
    } else if (draftAnn) {
      focusCard.value = {
        eyebrow: '社区公告',
        pillText: draftAnn.status === 'DRAFT' ? '待发布草稿' : '已发布',
        pillTone: draftAnn.status === 'DRAFT' ? 'amber' : 'cobalt',
        title: draftAnn.title,
        detail: `${draftAnn.createdByName || '物业团队'} · ${(draftAnn.content || '').slice(0, 28)}`,
        deadline: draftAnn.expireAt ? `有效期至 ${formatDue(draftAnn.expireAt)}` : '进入公告管理编辑发布',
        action: '公告管理',
        url: '/pages-property/announcement/index',
      }
    } else {
      focusCard.value = {
        eyebrow: '优先事项',
        pillText: '空闲',
        pillTone: 'gray',
        title: '暂无待处理的管家督办事项',
        detail: '可随时通过下方入口发布社区公告或组织社区活动',
        deadline: '随时可新建发布',
        action: '发布公告',
        url: '/pages-property/announcement/index',
      }
    }

    const firstAct: ActivityItem | undefined = actRes.data?.list?.[0]
    nextTask.value = firstAct
      ? {
          title: firstAct.title,
          detail: `${firstAct.location || '项目社区'} · 签到 ${firstAct.signInCount} 人`,
          action: '活动管理',
          url: '/pages-property/activity/index',
        }
      : {
          title: '社区活动管理',
          detail: '当前项目暂无活动记录，点击创建活动',
          action: '新建活动',
          url: '/pages-property/activity/index',
        }
  } else if (role === 'finance') {
    const [arRes, todosRes] = await Promise.all([
      safeCall(() => getHouseArPage(pid, { status: 'OVERDUE', pageNo: 1, pageSize: 5 })),
      safeCall(() => getFinanceTodos()),
    ])
    anyFailed = arRes.failed || todosRes.failed
    const arPage: HouseArPage | null = arRes.data
    const financeTodos: WorkbenchTodos | null = todosRes.data

    metrics.value = [
      { value: arPage ? String(arPage.overdueCount) : '—', label: '欠费房屋', tone: 'amber' },
      { value: arPage ? `¥${arPage.overdueTotal}` : '—', label: '累计欠费' },
      { value: financeTodos ? String(financeTodos.total) : '—', label: '财务待办' },
    ]

    const firstHouse = arPage?.list?.[0]
    focusCard.value = firstHouse
      ? {
          eyebrow: '待收款房屋',
          pillText: firstHouse.overdue ? '含逾期' : '待缴',
          pillTone: firstHouse.overdue ? 'red' : 'amber',
          title: `${firstHouse.buildingName || ''} ${firstHouse.unitName || ''} ${firstHouse.houseCode}`.trim(),
          detail: `业主：${firstHouse.payerName || '未登记'} · 未缴 ¥${firstHouse.outstanding}`,
          deadline: `共 ${firstHouse.billCount} 笔未结清账单`,
          action: '进入收款',
          url: `/pages-property/finance/index?houseId=${firstHouse.houseId}`,
        }
      : {
          eyebrow: '收费状态',
          pillText: '已结清',
          pillTone: 'cobalt',
          title: '当前项目暂无逾期未缴房屋',
          detail: '可进入财务收费台检索任意房屋或查看历史收款记录',
          deadline: '点击进入收费台',
          action: '打开收费台',
          url: '/pages-property/finance/index',
        }

    const firstTodo = financeTodos?.list?.[0]
    nextTask.value = firstTodo
      ? {
          title: firstTodo.title,
          detail: `${firstTodo.projectName}${firstTodo.amount ? ` · ¥${firstTodo.amount}` : ''}`,
          action: '收款记录',
          url: '/pages-property/finance/index?tab=receipts',
        }
      : {
          title: '收款流水台账',
          detail: '查看当前项目已开具的收款收据与支付方式汇总',
          action: '查看记录',
          url: '/pages-property/finance/index?tab=receipts',
        }
  } else if (role === 'engineer') {
    const [woRes, inspRes] = await Promise.all([
      safeCall(() => getWorkOrders(pid, { pageNo: 1, pageSize: 10, view: 'MINE' })),
      safeCall(() => getInspectionTasks(pid, { assigneeMode: 'MINE', pageNo: 1, pageSize: 10 })),
    ])
    anyFailed = woRes.failed || inspRes.failed
    const woPage = woRes.data
    const myOrders = woPage?.list ?? []
    const myTasks = inspRes.data?.list ?? []
    const openOrders = myOrders.filter(isOpenOrder)
    const openTasks = myTasks.filter(isOpenTask)

    metrics.value = [
      { value: woPage ? String(woPage.summary.mine) : '—', label: '我的待办' },
      { value: woPage ? String(woPage.summary.overdue) : '—', label: '超时工单', tone: 'amber' },
      { value: inspRes.data ? String(openTasks.length) : '—', label: '待办巡检' },
    ]

    const firstWo = openOrders[0]
    focusCard.value = firstWo
      ? buildWorkOrderFocus('优先处理工单', firstWo)
      : {
          eyebrow: '工单队列',
          pillText: '已清空',
          pillTone: 'cobalt',
          title: '暂无指派给您的待处理工单',
          detail: '可前往我的工单查看历史已完结工单或切换筛选视图',
          deadline: '当前无积压工单',
          action: '查看工单',
          url: '/pages-property/orders/index?view=MINE',
        }

    const firstTask = openTasks[0]
    nextTask.value = firstTask
      ? buildInspectionNext(firstTask)
      : {
          title: '设备巡检任务',
          detail: '当前无待执行巡检任务，点击查看全部记录',
          action: '巡检列表',
          url: '/pages-property/inspection/index?mode=MINE',
        }
  } else {
    // security & cleaning
    const [inspRes, woRes] = await Promise.all([
      safeCall(() => getInspectionTasks(pid, { assigneeMode: 'MINE', pageNo: 1, pageSize: 20 })),
      safeCall(() => getWorkOrders(pid, { pageNo: 1, pageSize: 10, view: 'MINE' })),
    ])
    anyFailed = inspRes.failed || woRes.failed
    const myTasks = inspRes.data?.list ?? []
    const openTasks = myTasks.filter(isOpenTask)
    const remainingPoints = openTasks.reduce((sum, t) => sum + Math.max(0, t.totalPoints - t.completedPoints), 0)
    const woPage = woRes.data
    const openOrders = (woPage?.list ?? []).filter(isOpenOrder)

    metrics.value = [
      { value: inspRes.data ? String(openTasks.length) : '—', label: '待办巡检' },
      { value: inspRes.data ? String(remainingPoints) : '—', label: '待检点位', tone: remainingPoints > 0 ? 'amber' : undefined },
      { value: woPage ? String(woPage.summary.mine) : '—', label: '我的工单' },
    ]

    const firstTask = openTasks[0]
    focusCard.value = firstTask
      ? {
          eyebrow: role === 'security' ? '本班秩序巡检' : '今日作业巡检',
          pillText: inspectionTaskStatusNames[firstTask.status] || firstTask.status,
          pillTone: firstTask.overdue ? 'red' : 'cobalt',
          title: firstTask.planName,
          detail: `${firstTask.taskNo} · 已完成 ${firstTask.completedPoints}/${firstTask.totalPoints} 点位`,
          deadline: `截止 ${formatDue(firstTask.dueAt)}`,
          action: '开始巡检',
          url: '/pages-property/inspection/index?mode=MINE',
        }
      : {
          eyebrow: '巡检任务',
          pillText: '已完成',
          pillTone: 'cobalt',
          title: '当前无待执行的巡检任务',
          detail: '可进入设备巡检页面查看已完结或团队任务记录',
          deadline: '点击查看巡检详情',
          action: '巡检列表',
          url: '/pages-property/inspection/index?mode=MINE',
        }

    const firstWo = openOrders[0]
    nextTask.value = firstWo
      ? {
          title: firstWo.title,
          detail: `${firstWo.workOrderNo} · ${WORK_ORDER_STATUS_NAMES[firstWo.status] || firstWo.status}`,
          action: '处理工单',
          url: `/pages-property/handle/index?id=${firstWo.id}`,
        }
      : {
          title: '我的工单队列',
          detail: '当前无待处理的个人工单',
          action: '查看工单',
          url: '/pages-property/orders/index?view=MINE',
        }
  }

  if (anyFailed) {
    dataError.value = '部分工作台数据接口请求失败，已显示空态或可用数据'
  }
  loadingData.value = false
}

const explicitRoleRef = ref<StaffRole | undefined>(undefined)

async function initAndLoad() {
  const ctx = await loadContext(explicitRoleRef.value)
  if (ctx && projectId.value) {
    await loadRoleDashboard()
  }
}

onLoad((options: Record<string, string> | undefined) => {
  const role = options?.role as StaffRole | undefined
  if (role && role in ROLE_CONFIGS) {
    explicitRoleRef.value = role
    setCurrentRole(role)
  }
})

onShow(() => {
  void initAndLoad()
})

function onPickProject() {
  pickProject(() => {
    void loadRoleDashboard()
  })
}

function goUrl(url?: string) {
  if (url)
    uni.navigateTo({ url })
}

function goMessages() {
  uni.switchTab({ url: '/pages/message/index' })
}
</script>

<template>
  <view class="prop-page">
    <view class="content">
      <!-- 未登录或上下文错误态 -->
      <view v-if="ctxError" class="prop-state-card">
        <view class="state-title">
          {{ ctxError }}
        </view>
        <view class="state-desc">
          登录后将展示您的姓名、授权项目及对应岗位实时业务数据
        </view>
        <view v-if="!tokenStore.hasLogin" class="prop-btn primary state-btn" @click="toLoginPage()">
          前往登录
        </view>
        <view v-else class="prop-btn primary state-btn" @click="initAndLoad()">
          重新加载
        </view>
      </view>

      <view v-else-if="ctxLoading && !activeProject" class="prop-state-card">
        <text>正在加载员工与项目信息...</text>
      </view>

      <template v-else>
        <!-- 顶部深海钴蓝主视觉指挥卡 -->
        <view class="hero-card">
          <view class="hero-top">
            <view class="hero-project" @click="onPickProject">
              <view class="i-lucide-building-2 ic-27" />
              <text class="hero-project-name">{{ activeProject?.name || '未选择项目' }}</text>
              <view v-if="projects.length > 1" class="i-lucide-chevron-down ic-25" />
            </view>
            <view class="hero-role-badge">
              {{ config.roleBadge }}
            </view>
          </view>

          <view class="hero-greeting">
            {{ timeGreeting() }}，{{ employeeName || '员工' }}
          </view>
          <view class="hero-scope">
            {{ config.scopeSubtitle }}<text v-if="deptName"> · {{ deptName }}</text>
          </view>

          <!-- 实时指标栏 -->
          <view class="hero-metrics">
            <view v-for="m in metrics" :key="m.label" class="hero-metric">
              <view class="metric-value" :class="{ amber: m.tone === 'amber' }">
                {{ m.value }}
              </view>
              <view class="metric-label">
                {{ m.label }}
              </view>
            </view>
          </view>
        </view>

        <!-- 接口局部异常提示 -->
        <view v-if="dataError" class="warn-banner" @click="loadRoleDashboard()">
          <view class="i-lucide-circle-alert ic-27" />
          <text class="warn-text">{{ dataError }}，点击重试</text>
        </view>

        <!-- 岗位应用（仅展示已有真实页面与接口的入口） -->
        <view class="apps-section">
          <view class="prop-section-title">
            <text class="title-text">岗位应用</text>
            <view class="more">
              {{ loadingData ? '刷新中...' : '快捷直达' }}
            </view>
          </view>
          <view class="app-grid" :class="config.appsGrid">
            <view
              v-for="app in config.apps"
              :key="app.name"
              class="app"
              @click="goUrl(app.url)"
            >
              <view class="app-icon-box">
                <view class="app-icon" :class="app.icon" />
              </view>
              <text class="app-name">{{ app.name }}</text>
            </view>
          </view>
        </view>

        <!-- 优先事项卡 -->
        <view v-if="focusCard" class="focus-card">
          <view class="focus-top">
            <view class="focus-eyebrow">
              {{ focusCard.eyebrow }}
            </view>
            <view class="pill" :class="focusCard.pillTone">
              {{ focusCard.pillText }}
            </view>
          </view>
          <view class="focus-title">
            {{ focusCard.title }}
          </view>
          <view class="focus-detail">
            {{ focusCard.detail }}
          </view>
          <view class="focus-bottom">
            <view class="focus-deadline">
              <view class="i-lucide-clock-3 ic-27" />
              <text>{{ focusCard.deadline }}</text>
            </view>
            <view v-if="focusCard.url && focusCard.action" class="prop-btn primary focus-btn" @click="goUrl(focusCard.url)">
              <text>{{ focusCard.action }}</text>
              <view class="i-lucide-arrow-right ic-29" />
            </view>
          </view>
        </view>

        <!-- 下一任务 -->
        <view v-if="nextTask" class="next-task" @click="goUrl(nextTask.url)">
          <view class="next-text">
            <view class="next-title">
              {{ nextTask.title }}
            </view>
            <view class="next-detail">
              {{ nextTask.detail }}
            </view>
          </view>
          <view v-if="nextTask.url && nextTask.action" class="next-action">
            <text>{{ nextTask.action }}</text>
            <view class="i-lucide-chevron-right ic-25" />
          </view>
        </view>

        <!-- 站内消息条 -->
        <view class="message-strip" @click="goMessages">
          <view class="i-lucide-bell ic-29 strip-bell" />
          <text class="strip-text">{{ latestMessage }}</text>
          <text v-if="unreadCount > 0" class="strip-count">{{ unreadCount }}</text>
          <view class="i-lucide-chevron-right ic-25 strip-arrow" />
        </view>
      </template>
    </view>

    <StaffTabbar active-action="home" :unread-count="unreadCount" />
  </view>
</template>

<style lang="scss" scoped>
@import '../styles/property-theme.scss';

.content {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  padding: 24rpx 28rpx 20rpx;
  padding-bottom: calc(156rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
}

.hero-card {
  background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
  border-radius: 24rpx;
  padding: 26rpx 26rpx 22rpx;
  color: #ffffff;
  box-shadow: 0 12rpx 28rpx rgba(15, 23, 42, 0.16);
}

.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.hero-project {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  background: rgba(255, 255, 255, 0.14);
  border: 2rpx solid rgba(255, 255, 255, 0.22);
  border-radius: 999rpx;
  padding: 6rpx 16rpx;
  font-size: 23rpx;
  color: #f8fafc;
  max-width: 70%;
}

.hero-project-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-role-badge {
  font-size: 22rpx;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
  background: rgba(96, 165, 250, 0.22);
  border: 2rpx solid rgba(147, 197, 253, 0.45);
  color: #dbeafe;
  font-weight: 500;
  white-space: nowrap;
}

.hero-greeting {
  font-size: 40rpx;
  line-height: 54rpx;
  font-weight: 700;
  margin-top: 20rpx;
  color: #ffffff;
}

.hero-scope {
  font-size: 23rpx;
  line-height: 34rpx;
  color: #cbd5e1;
  margin-top: 4rpx;
}

.hero-metrics {
  display: flex;
  margin-top: 22rpx;
  padding-top: 18rpx;
  border-top: 2rpx solid rgba(255, 255, 255, 0.14);
}

.hero-metric {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
  border-right: 2rpx solid rgba(255, 255, 255, 0.12);

  &:last-child {
    border-right: 0;
  }
}

.metric-value {
  font-size: 42rpx;
  line-height: 50rpx;
  font-weight: 700;
  color: #ffffff;
  font-variant-numeric: tabular-nums;

  &.amber {
    color: #fcd34d;
  }
}

.metric-label {
  font-size: 22rpx;
  line-height: 32rpx;
  color: #cbd5e1;
}

.warn-banner {
  display: flex;
  align-items: center;
  gap: 10rpx;
  background: #fef3c7;
  border: 2rpx solid #fde68a;
  color: #92400e;
  padding: 14rpx 20rpx;
  border-radius: 16rpx;
  font-size: 23rpx;
}

.warn-text {
  flex: 1;
}

.apps-section {
  .prop-section-title {
    margin-bottom: 12rpx;
  }
}

.app-grid {
  display: flex;
  flex-wrap: wrap;
  background: #ffffff;
  border: 2rpx solid #e2e8f0;
  border-radius: 22rpx;
  padding: 14rpx 10rpx;
  box-shadow: 0 4rpx 16rpx rgba(15, 23, 42, 0.04);
}

.app {
  width: 33.333%;
  padding: 12rpx 4rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 10rpx;
  box-sizing: border-box;
}

.app-grid.four .app {
  width: 25%;
}

.app-icon-box {
  width: 76rpx;
  height: 76rpx;
  border-radius: 20rpx;
  background: #eff6ff;
  border: 2rpx solid #dbeafe;
  display: flex;
  align-items: center;
  justify-content: center;
}

.app-icon {
  width: 38rpx;
  height: 38rpx;
  color: #1e40af;
}

.app-name {
  font-size: 25rpx;
  line-height: 34rpx;
  font-weight: 500;
  white-space: nowrap;
  color: #1e293b;
}

.focus-card {
  padding: 22rpx 24rpx;
  background: #ffffff;
  border: 2rpx solid #e2e8f0;
  border-left: 8rpx solid #1e40af;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(15, 23, 42, 0.04);
}

.focus-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.focus-eyebrow {
  font-size: 23rpx;
  color: #64748b;
  font-weight: 500;
}

.focus-title {
  font-size: 32rpx;
  line-height: 46rpx;
  margin-top: 10rpx;
  font-weight: 600;
  color: #0f172a;
}

.focus-detail {
  font-size: 24rpx;
  line-height: 36rpx;
  color: #475569;
  margin-top: 4rpx;
}

.focus-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16rpx;
  padding-top: 14rpx;
  border-top: 2rpx solid #f1f5f9;
  gap: 14rpx;
}

.focus-deadline {
  font-size: 23rpx;
  line-height: 34rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
  color: #b45309;
  flex: 1;
  min-width: 0;
}

.focus-btn {
  height: 76rpx;
  padding: 0 24rpx;
  font-size: 25rpx;
  flex: none;
}

.next-task {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 22rpx;
  border: 2rpx solid #e2e8f0;
  background: #ffffff;
  border-radius: 20rpx;
  gap: 14rpx;
  box-shadow: 0 4rpx 14rpx rgba(15, 23, 42, 0.03);
}

.next-text {
  min-width: 0;
  flex: 1;
}

.next-title {
  font-size: 27rpx;
  line-height: 38rpx;
  font-weight: 600;
  color: #0f172a;
}

.next-detail {
  font-size: 23rpx;
  line-height: 34rpx;
  color: #64748b;
  margin-top: 4rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.next-action {
  display: flex;
  align-items: center;
  gap: 4rpx;
  font-size: 24rpx;
  font-weight: 500;
  color: #1e40af;
  white-space: nowrap;
  flex-shrink: 0;
}

.message-strip {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 0 20rpx;
  height: 76rpx;
  border-radius: 16rpx;
  background: #eef2f7;
  border: 2rpx solid #e2e8f0;
}

.strip-bell {
  color: #1e40af;
}

.strip-text {
  font-size: 23rpx;
  line-height: 34rpx;
  color: #334155;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.strip-count {
  font-size: 22rpx;
  line-height: 30rpx;
  color: #ffffff;
  background: #dc2626;
  padding: 2rpx 12rpx;
  border-radius: 999rpx;
  font-weight: 600;
}

.strip-arrow {
  color: #64748b;
}
</style>

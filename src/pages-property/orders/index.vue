<script lang="ts" setup>
import type { EmployeeCandidate } from '@/api/property/common'
import type { WorkOrderSummary, WorkOrderView, WorkOrderViewScope } from '@/api/property/workOrder'
import dayjs from 'dayjs'
import { computed, reactive, ref } from 'vue'
import { propertyCommandKey } from '@/api/property/common'
import {
  acceptWorkOrder,
  actOnWorkOrder,
  getWorkOrders,
  WORK_ORDER_STATUS_NAMES,
  WORK_ORDER_TYPE_NAMES,
} from '@/api/property/workOrder'
import { toLoginPage } from '@/utils/toLoginPage'
import StaffTabbar from '../components/staff-tabbar.vue'
import { usePropertyContext } from '../composables/usePropertyContext'
import { defaultOrdersViewForRole } from '../config/roles'
import { currentRole } from '../store'

defineOptions({ name: 'PropertyStaffOrders' })

definePage({
  excludeLoginPath: true,
  style: {
    navigationBarTitleText: '我的工单',
    navigationBarBackgroundColor: '#FFFFFF',
    navigationBarTextStyle: 'black',
    backgroundColor: '#F5F7FA',
  },
})

const {
  tokenStore,
  ctxLoading,
  ctxError,
  employeeName,
  projects,
  projectId,
  activeProject,
  loadContext,
  pickProject,
} = usePropertyContext()

const loading = ref(false)
const loadingMore = ref(false)
const listError = ref('')
const explicitView = ref<WorkOrderViewScope | null>(null)
const activeView = ref<WorkOrderViewScope>('MINE')
const searchField = ref<'houseCode' | 'title' | 'workOrderNo'>('title')
const searchKeyword = ref('')
const sortAsc = ref(true)
const pageNo = ref(1)
const total = ref(0)

const orders = ref<WorkOrderView[]>([])
const assignees = ref<EmployeeCandidate[]>([])
const summary = ref<WorkOrderSummary>({
  mine: 0,
  acceptance: 0,
  unassigned: 0,
  overdue: 0,
  total: 0,
})

const viewTabs = computed(() => [
  { key: 'MINE' as WorkOrderViewScope, label: '我的待办', count: summary.value.mine },
  { key: 'ACCEPT' as WorkOrderViewScope, label: '待验收', count: summary.value.acceptance },
  { key: 'UNASSIGNED' as WorkOrderViewScope, label: '待派单', count: summary.value.unassigned },
  { key: 'OVERDUE' as WorkOrderViewScope, label: '已超时', count: summary.value.overdue },
  { key: 'ALL' as WorkOrderViewScope, label: '全部', count: summary.value.total },
])

const sortedOrders = computed(() => {
  const list = [...orders.value]
  return list.sort((a, b) => {
    const ta = a.dueAt ? dayjs(a.dueAt).valueOf() : Number.MAX_SAFE_INTEGER
    const tb = b.dueAt ? dayjs(b.dueAt).valueOf() : Number.MAX_SAFE_INTEGER
    return sortAsc.value ? ta - tb : tb - ta
  })
})

function statusPillTone(order: WorkOrderView): 'amber' | 'cobalt' | 'gray' | 'red' | 'teal' {
  if (order.overdue)
    return 'red'
  if (order.status === 'IN_PROGRESS' || order.status === 'ACCEPTED')
    return 'cobalt'
  if (order.status === 'COMPLETED')
    return 'teal'
  if (order.status === 'PENDING_ACCEPTANCE' || order.status === 'RETURNED' || order.status === 'DISPATCHED')
    return 'amber'
  return 'gray'
}

function formatDue(value?: null | string): string {
  return value ? dayjs(value).format('MM-DD HH:mm') : '未设定'
}

async function loadOrders(append = false) {
  if (!projectId.value)
    return
  if (append) {
    if (loadingMore.value || orders.value.length >= total.value)
      return
    loadingMore.value = true
  } else {
    loading.value = true
    pageNo.value = 1
  }
  listError.value = ''
  try {
    const nextPage = append ? pageNo.value + 1 : 1
    const kw = searchKeyword.value.trim()
    const res = await getWorkOrders(projectId.value, {
      pageNo: nextPage,
      pageSize: 20,
      view: activeView.value,
      title: searchField.value === 'title' && kw ? kw : undefined,
      houseCode: searchField.value === 'houseCode' && kw ? kw : undefined,
      workOrderNo: searchField.value === 'workOrderNo' && kw ? kw : undefined,
    })
    const fetched = res.list || []
    orders.value = append ? [...orders.value, ...fetched] : fetched
    total.value = res.total ?? orders.value.length
    pageNo.value = nextPage
    assignees.value = res.assignees || []
    summary.value = res.summary || { mine: 0, acceptance: 0, unassigned: 0, overdue: 0, total: 0 }
  } catch (err: any) {
    listError.value = err?.msg || err?.message || '加载工单列表失败'
    if (!append)
      orders.value = []
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

async function initAndLoad() {
  const ctx = await loadContext()
  if (ctx && projectId.value) {
    if (!explicitView.value) {
      activeView.value = defaultOrdersViewForRole(currentRole.value)
    }
    await loadOrders(false)
  }
}

onLoad((options: Record<string, string> | undefined) => {
  const view = options?.view as WorkOrderViewScope | undefined
  if (view && ['ALL', 'MINE', 'ACCEPT', 'UNASSIGNED', 'OVERDUE'].includes(view)) {
    explicitView.value = view
    activeView.value = view
  }
})

onShow(() => {
  void initAndLoad()
})

function onPickProject() {
  pickProject(() => {
    void loadOrders()
  })
}

function switchView(next: WorkOrderViewScope) {
  if (activeView.value === next)
    return
  activeView.value = next
  void loadOrders()
}

function cycleSearchField() {
  const order: Array<'houseCode' | 'title' | 'workOrderNo'> = ['title', 'houseCode', 'workOrderNo']
  const idx = order.indexOf(searchField.value)
  searchField.value = order[(idx + 1) % order.length]!
}

const searchFieldLabel = computed(() =>
  searchField.value === 'houseCode' ? '房号' : searchField.value === 'workOrderNo' ? '工单号' : '标题',
)

function openDetail(order: WorkOrderView) {
  uni.navigateTo({ url: `/pages-property/handle/index?id=${order.id}` })
}

// ---------- 工单动作处理 ----------
const actingId = ref('')

async function runDirectAction(order: WorkOrderView, action: 'ACK' | 'RESUME' | 'START') {
  if (actingId.value)
    return
  actingId.value = order.id
  try {
    await actOnWorkOrder(
      projectId.value,
      order.id,
      { expectedVersion: order.version, action },
      propertyCommandKey(),
    )
    uni.showToast({
      title: action === 'ACK' ? '已接单' : action === 'START' ? '已开始处理' : '已恢复处理',
      icon: 'success',
    })
    await loadOrders()
  } catch {
    /* 拦截器已提示 */
  } finally {
    actingId.value = ''
  }
}

// 派单 / 转派 / 暂停 / 退回弹窗
const actionModal = reactive({
  open: false,
  mode: '' as 'ASSIGN' | 'PAUSE' | 'REFUSE' | 'TRANSFER' | '',
  order: null as WorkOrderView | null,
  assigneeId: '',
  reason: '',
  submitting: false,
})

function openActionModal(order: WorkOrderView, mode: 'ASSIGN' | 'PAUSE' | 'REFUSE' | 'TRANSFER') {
  actionModal.order = order
  actionModal.mode = mode
  actionModal.assigneeId = assignees.value[0]?.id ?? ''
  actionModal.reason = ''
  actionModal.open = true
}

async function submitActionModal() {
  const ord = actionModal.order
  if (!ord || !actionModal.mode || actionModal.submitting)
    return
  if ((actionModal.mode === 'ASSIGN' || actionModal.mode === 'TRANSFER') && !actionModal.assigneeId) {
    uni.showToast({ title: '请选择执行人员', icon: 'none' })
    return
  }
  if ((actionModal.mode === 'PAUSE' || actionModal.mode === 'REFUSE') && !actionModal.reason.trim()) {
    uni.showToast({ title: '请填写原因说明', icon: 'none' })
    return
  }
  actionModal.submitting = true
  try {
    await actOnWorkOrder(
      projectId.value,
      ord.id,
      {
        expectedVersion: ord.version,
        action: actionModal.mode,
        assigneeId: actionModal.assigneeId || undefined,
        reason: actionModal.reason.trim() || undefined,
      },
      propertyCommandKey(),
    )
    actionModal.open = false
    uni.showToast({ title: '操作成功', icon: 'success' })
    await loadOrders()
  } catch {
    /* 拦截器已提示 */
  } finally {
    actionModal.submitting = false
  }
}

// 验收弹窗
const acceptModal = reactive({
  open: false,
  order: null as WorkOrderView | null,
  result: 'PASS' as 'PASS' | 'REJECT',
  comment: '',
  submitting: false,
})

function openAcceptModal(order: WorkOrderView) {
  acceptModal.order = order
  acceptModal.result = 'PASS'
  acceptModal.comment = ''
  acceptModal.open = true
}

async function submitAcceptModal() {
  const ord = acceptModal.order
  if (!ord || acceptModal.submitting)
    return
  if (!acceptModal.comment.trim()) {
    uni.showToast({ title: '请填写验收意见', icon: 'none' })
    return
  }
  acceptModal.submitting = true
  try {
    await acceptWorkOrder(
      projectId.value,
      ord.id,
      {
        expectedVersion: ord.version,
        result: acceptModal.result,
        comment: acceptModal.comment.trim(),
      },
      propertyCommandKey(),
    )
    acceptModal.open = false
    uni.showToast({ title: acceptModal.result === 'PASS' ? '验收通过' : '已驳回重修', icon: 'success' })
    await loadOrders()
  } catch {
    /* 拦截器已提示 */
  } finally {
    acceptModal.submitting = false
  }
}
</script>

<template>
  <view class="prop-page">
    <view class="content">
      <view v-if="ctxError" class="prop-state-card">
        <view class="state-title">
          {{ ctxError }}
        </view>
        <view v-if="!tokenStore.hasLogin" class="prop-btn primary state-btn" @click="toLoginPage()">
          前往登录
        </view>
        <view v-else class="prop-btn primary state-btn" @click="initAndLoad()">
          重新加载
        </view>
      </view>

      <view v-else-if="ctxLoading && !activeProject" class="prop-state-card">
        <text>正在加载项目与工单数据...</text>
      </view>

      <template v-else>
        <!-- 顶部项目与人员栏 -->
        <view class="prop-topbar">
          <view class="project-chip" @click="onPickProject">
            <text class="project-chip-text">{{ activeProject?.name || '选择项目' }}</text>
            <view v-if="projects.length > 1" class="i-lucide-chevron-down ic-25" />
          </view>
          <view class="staff-chip">
            <text>{{ employeeName || '员工' }}</text>
          </view>
        </view>

        <!-- 搜索框 -->
        <view class="prop-search">
          <view class="field-tag" @click="cycleSearchField">
            <text>{{ searchFieldLabel }}</text>
            <view class="i-lucide-chevron-down ic-21" />
          </view>
          <input
            v-model="searchKeyword"
            class="search-input"
            :placeholder="`按${searchFieldLabel}搜索工单`"
            confirm-type="search"
            @confirm="loadOrders()"
          >
          <view class="search-action" @click="loadOrders()">
            搜索
          </view>
        </view>

        <!-- 视图标签栏 -->
        <scroll-view scroll-x class="order-tabs-scroll">
          <view class="order-tabs">
            <view
              v-for="tab in viewTabs"
              :key="tab.key"
              class="order-tab"
              :class="{ selected: activeView === tab.key }"
              @click="switchView(tab.key)"
            >
              <text>{{ tab.label }} {{ tab.count > 0 ? tab.count : '' }}</text>
              <view v-if="activeView === tab.key" class="tab-underline" />
            </view>
          </view>
        </scroll-view>

        <!-- 列表头与排序 -->
        <view class="prop-row prop-between list-caption">
          <text>共 {{ sortedOrders.length }} 条工单</text>
          <view class="sort-btn" @click="sortAsc = !sortAsc">
            <text>{{ sortAsc ? '截止时间升序' : '截止时间降序' }}</text>
            <view class="i-lucide-arrow-down-wide-narrow ic-27" />
          </view>
        </view>

        <view v-if="listError" class="prop-state-card">
          <view class="state-title">
            {{ listError }}
          </view>
          <view class="prop-btn primary state-btn" @click="loadOrders()">
            重新加载
          </view>
        </view>

        <view v-else-if="loading && sortedOrders.length === 0" class="prop-state-card">
          <text>正在加载工单列表...</text>
        </view>

        <view v-else-if="sortedOrders.length === 0" class="prop-state-card">
          <view class="state-title">
            当前视图下暂无工单
          </view>
          <view class="state-desc">
            可切换上方标签或更换搜索条件
          </view>
        </view>

        <view v-else class="order-list">
          <view v-for="order in sortedOrders" :key="order.id" class="order" @click="openDetail(order)">
            <view class="prop-row prop-between">
              <view class="eyebrow">
                {{ order.workOrderNo }} · {{ WORK_ORDER_TYPE_NAMES[order.type] || order.type }}
              </view>
              <view class="pill" :class="statusPillTone(order)">
                {{ WORK_ORDER_STATUS_NAMES[order.status] || order.status }}
              </view>
            </view>

            <view class="order-title">
              {{ order.title }}
            </view>

            <view class="location">
              <view class="i-lucide-map-pin ic-27" />
              <text>{{ [order.houseCode, order.pointName].filter(Boolean).join(' · ') || '公共区域' }}</text>
              <text v-if="order.assigneeName" class="sep">·</text>
              <text v-if="order.assigneeName">{{ order.assigneeName }}</text>
            </view>

            <view class="order-bottom" @click.stop>
              <view class="deadline" :class="{ 'red-text': order.overdue }">
                <view class="i-lucide-clock-3 ic-25" />
                <view>
                  <view>{{ formatDue(order.dueAt) }}</view>
                  <view class="deadline-note">
                    {{ order.overdue ? '已超时' : '计划时限' }}
                  </view>
                </view>
              </view>

              <view class="action-group">
                <view
                  v-if="order.allowedActions.includes('ACK')"
                  class="prop-btn soft"
                  @click="runDirectAction(order, 'ACK')"
                >
                  接单
                </view>
                <view
                  v-if="order.allowedActions.includes('START')"
                  class="prop-btn soft"
                  @click="runDirectAction(order, 'START')"
                >
                  开始
                </view>
                <view
                  v-if="order.allowedActions.includes('RESUME')"
                  class="prop-btn soft"
                  @click="runDirectAction(order, 'RESUME')"
                >
                  恢复
                </view>
                <view
                  v-if="order.allowedActions.includes('SUBMIT')"
                  class="prop-btn primary sm-btn"
                  @click="openDetail(order)"
                >
                  处理回填
                </view>
                <view
                  v-if="order.allowedActions.includes('ASSIGN')"
                  class="prop-btn soft"
                  @click="openActionModal(order, 'ASSIGN')"
                >
                  派单
                </view>
                <view
                  v-if="order.allowedActions.includes('TRANSFER') && !order.allowedActions.includes('SUBMIT')"
                  class="prop-btn secondary sm-btn"
                  @click="openActionModal(order, 'TRANSFER')"
                >
                  转派
                </view>
                <view
                  v-if="order.allowedActions.includes('ACCEPT')"
                  class="prop-btn primary sm-btn"
                  @click="openAcceptModal(order)"
                >
                  验收
                </view>
              </view>
            </view>
          </view>
        </view>
        <view v-if="orders.length < total" class="prop-btn secondary" @click="loadOrders(true)">
          {{ loadingMore ? '加载中...' : `加载更多 (${orders.length}/${total})` }}
        </view>
      </template>
    </view>

    <!-- 派单 / 转派 / 暂停 / 退回弹窗 -->
    <view v-if="actionModal.open" class="prop-sheet-mask" @click.self="actionModal.open = false">
      <view class="prop-dialog-card">
        <view class="dialog-title">
          {{
            actionModal.mode === 'ASSIGN' ? '指派工单'
            : actionModal.mode === 'TRANSFER' ? '转派工单'
              : actionModal.mode === 'PAUSE' ? '暂停工单' : '退回工单'
          }}
        </view>
        <view v-if="actionModal.mode === 'ASSIGN' || actionModal.mode === 'TRANSFER'" class="dialog-section">
          <view class="sec-label">
            选择处理人员
          </view>
          <view v-if="assignees.length === 0" class="muted">
            暂无可选执行人员
          </view>
          <view v-else class="chip-row">
            <view
              v-for="emp in assignees"
              :key="emp.id"
              class="chip"
              :class="{ selected: actionModal.assigneeId === emp.id }"
              @click="actionModal.assigneeId = emp.id"
            >
              {{ emp.name }}
            </view>
          </view>
        </view>
        <view class="prop-field dialog-section">
          <view class="label">
            原因/备注
          </view>
          <textarea
            v-model="actionModal.reason"
            class="field-textarea"
            placeholder="请输入说明"
          />
        </view>
        <view class="dialog-btns">
          <view class="prop-btn secondary flex-1" @click="actionModal.open = false">
            取消
          </view>
          <view class="prop-btn primary flex-1" @click="submitActionModal">
            {{ actionModal.submitting ? '提交中...' : '确认' }}
          </view>
        </view>
      </view>
    </view>

    <!-- 验收弹窗 -->
    <view v-if="acceptModal.open" class="prop-sheet-mask" @click.self="acceptModal.open = false">
      <view class="prop-dialog-card">
        <view class="dialog-title">
          工单验收
        </view>
        <view class="chip-row dialog-section">
          <view class="chip" :class="{ selected: acceptModal.result === 'PASS' }" @click="acceptModal.result = 'PASS'">
            验收通过
          </view>
          <view class="chip bad" :class="{ selected: acceptModal.result === 'REJECT' }" @click="acceptModal.result = 'REJECT'">
            驳回重修
          </view>
        </view>
        <view class="prop-field dialog-section">
          <view class="label">
            验收意见 <text class="required">*</text>
          </view>
          <textarea v-model="acceptModal.comment" class="field-textarea" placeholder="请填写验收说明" />
        </view>
        <view class="dialog-btns">
          <view class="prop-btn secondary flex-1" @click="acceptModal.open = false">
            取消
          </view>
          <view class="prop-btn primary flex-1" @click="submitAcceptModal">
            {{ acceptModal.submitting ? '提交中...' : '提交验收' }}
          </view>
        </view>
      </view>
    </view>

    <StaffTabbar active-action="orders" />
  </view>
</template>

<style lang="scss" scoped>
@import '../styles/property-theme.scss';

.content {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 24rpx 28rpx 24rpx;
  padding-bottom: calc(124rpx + env(safe-area-inset-bottom) + 24rpx);
  min-height: 100vh;
  box-sizing: border-box;
}

.field-tag {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  font-size: 23rpx;
  color: #1e40af;
  background: #eff6ff;
  padding: 6rpx 14rpx;
  border-radius: 10rpx;
  font-weight: 500;
}

.order-tabs-scroll {
  width: 100%;
  white-space: nowrap;
}

.order-tabs {
  display: inline-flex;
  min-width: 100%;
  border-bottom: 2rpx solid #e2e8f0;
  min-height: 76rpx;
  gap: 20rpx;
}

.order-tab {
  position: relative;
  flex-shrink: 0;
  padding: 12rpx 10rpx 18rpx;
  font-size: 25rpx;
  color: #64748b;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;

  &.selected {
    color: #1e40af;
    font-weight: 600;
  }
}

.tab-underline {
  position: absolute;
  bottom: -2rpx;
  height: 6rpx;
  background: #1e40af;
  width: 48rpx;
  left: calc(50% - 24rpx);
  border-radius: 4rpx;
}

.list-caption {
  font-size: 23rpx;
  color: #64748b;
}

.sort-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 23rpx;
  color: #1e40af;
}

.order-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.order {
  background: #ffffff;
  border: 2rpx solid #e2e8f0;
  border-radius: 20rpx;
  padding: 22rpx 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(15, 23, 42, 0.04);
}

.order-title {
  margin: 10rpx 0;
  font-size: 30rpx;
  line-height: 44rpx;
  font-weight: 600;
  color: #0f172a;
}

.location {
  font-size: 24rpx;
  color: #475569;
  display: flex;
  gap: 8rpx;
  align-items: center;
  line-height: 34rpx;
}

.order-bottom {
  border-top: 2rpx solid #f1f5f9;
  margin-top: 18rpx;
  padding-top: 16rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.deadline {
  font-size: 24rpx;
  color: #334155;
  display: flex;
  align-items: flex-start;
  gap: 8rpx;
}

.deadline-note {
  font-size: 21rpx;
  color: #64748b;
  margin-top: 2rpx;
}

.action-group {
  display: flex;
  gap: 10rpx;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.sm-btn {
  height: 76rpx;
  padding: 0 24rpx;
  font-size: 24rpx;
}

.dialog-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #0f172a;
}

.dialog-section {
  margin-top: 20rpx;
}

.sec-label {
  font-size: 25rpx;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 12rpx;
}

.dialog-btns {
  display: flex;
  gap: 16rpx;
  margin-top: 24rpx;
}

.flex-1 {
  flex: 1;
}
</style>

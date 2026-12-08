<script lang="ts" setup>
import type {
  EmployeeCandidate,
  InspectionItem,
  InspectionTask,
  PropertyProject,
  ResultItemSubmission,
  TaskPoint,
} from '@/api/property/inspection'
import dayjs from 'dayjs'
import { computed, reactive, ref } from 'vue'
import { uploadFile } from '@/api/infra/file'
import {
  convertInspectionResult,
  getInspectionTasks,
  getPropertyContext,
  getSelectedProjectId,
  inspectionTaskStatusNames,
  propertyCommandKey,
  reviewInspectionTask,
  setSelectedProjectId,
  submitInspectionResults,
  transferInspectionTask,
  verifyMethodNames,
} from '@/api/property/inspection'
import { useTokenStore } from '@/store/token'
import { toLoginPage } from '@/utils/toLoginPage'
import StaffTabbar from '../components/staff-tabbar.vue'
import { defaultInspectionModeForRole } from '../config/roles'
import { currentRole, resetRoleState, syncRoleForContext } from '../store'

defineOptions({ name: 'PropertyStaffInspection' })

definePage({
  excludeLoginPath: true,
  style: {
    navigationBarTitleText: '设备巡检',
    navigationBarBackgroundColor: '#FFFFFF',
    navigationBarTextStyle: 'black',
    backgroundColor: '#F5F7FA',
  },
})

const tokenStore = useTokenStore()

const loading = ref(false)
const errorText = ref('')
const employeeName = ref('')
const projects = ref<PropertyProject[]>([])
const projectId = ref('')
const tasks = ref<InspectionTask[]>([])
const activeTaskId = ref('')
const statusFilter = ref<'ALL' | 'COMPLETED' | 'MISSED' | 'OPEN' | 'PENDING_REVIEW'>('OPEN')
const explicitMode = ref<'ALL' | 'MINE' | null>(null)
const assigneeMode = ref<'ALL' | 'MINE'>('MINE')
const canManage = ref(false)
const executorCandidates = ref<EmployeeCandidate[]>([])
const workOrderCandidates = ref<EmployeeCandidate[]>([])

const activeProject = computed(() => projects.value.find(p => p.id === projectId.value))
const activeTask = computed(() => tasks.value.find(t => t.id === activeTaskId.value) ?? tasks.value[0])
const otherTasks = computed(() => tasks.value.filter(t => t.id !== activeTask.value?.id))

const exceptionPoints = computed(() =>
  (activeTask.value?.points ?? []).filter(p => p.result === 'EXCEPTION'),
)

const nextPendingPoint = computed(() =>
  (activeTask.value?.points ?? []).find(p => !p.result) ?? null,
)

function taskActionable(task?: InspectionTask): boolean {
  if (!task)
    return false
  return task.status === 'PENDING' || task.status === 'IN_PROGRESS'
}

function isPointLocked(point: TaskPoint): boolean {
  const task = activeTask.value
  if (!task || !task.requireSequence || !taskActionable(task))
    return false
  if (point.result)
    return false
  const firstPending = nextPendingPoint.value
  return Boolean(firstPending && firstPending.pointId !== point.pointId)
}

function formatDue(value?: null | string): string {
  return value ? dayjs(value).format('MM-DD HH:mm') : '—'
}

function statusPillTone(status: string): 'amber' | 'cobalt' | 'gray' | 'teal' {
  if (status === 'IN_PROGRESS')
    return 'cobalt'
  if (status === 'COMPLETED')
    return 'teal'
  if (status === 'PENDING_REVIEW' || status === 'MISSED')
    return 'amber'
  return 'gray'
}

function parseOptions(raw?: null | string): string[] {
  if (!raw || !raw.trim())
    return []
  const trimmed = raw.trim()
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed))
        return parsed.map(x => String(x)).filter(Boolean)
    } catch { /* fall through to comma split */ }
  }
  return trimmed.split(/[,，]/).map(s => s.trim()).filter(Boolean)
}

async function initAndLoad() {
  if (!tokenStore.hasLogin) {
    errorText.value = '请先登录员工账号后再执行巡检任务'
    resetRoleState()
    return
  }
  loading.value = true
  errorText.value = ''
  try {
    const ctx = await getPropertyContext()
    employeeName.value = ctx.employee?.nickname || ''
    syncRoleForContext(ctx.employee?.id || '', ctx.roles)
    if (!explicitMode.value) {
      assigneeMode.value = defaultInspectionModeForRole(currentRole.value)
    }
    projects.value = ctx.projects || []
    if (projects.value.length === 0) {
      errorText.value = '当前账号未分配任何物业项目权限'
      tasks.value = []
      return
    }
    const stored = getSelectedProjectId()
    const valid = projects.value.find(p => p.id === stored)
    projectId.value = valid ? valid.id : projects.value[0]!.id
    setSelectedProjectId(projectId.value)
    await loadTasks()
  } catch (err: any) {
    errorText.value = err?.msg || err?.message || '加载巡检上下文失败'
  } finally {
    loading.value = false
  }
}

async function loadTasks() {
  if (!projectId.value)
    return
  loading.value = true
  errorText.value = ''
  try {
    const statusParam = statusFilter.value === 'ALL' || statusFilter.value === 'OPEN'
      ? undefined
      : statusFilter.value
    const res = await getInspectionTasks(projectId.value, {
      assigneeMode: assigneeMode.value,
      pageNo: 1,
      pageSize: 30,
      status: statusParam,
    })
    canManage.value = res.canManage
    executorCandidates.value = res.executorCandidates || []
    workOrderCandidates.value = res.workOrderExecutorCandidates || []
    const rawList = res.list || []
    tasks.value = statusFilter.value === 'OPEN'
      ? rawList.filter(t => t.status === 'PENDING' || t.status === 'IN_PROGRESS' || t.status === 'PENDING_REVIEW')
      : rawList
    if (tasks.value.length > 0 && !tasks.value.some(t => t.id === activeTaskId.value)) {
      activeTaskId.value = tasks.value[0]!.id
    } else if (tasks.value.length === 0) {
      activeTaskId.value = ''
    }
  } catch (err: any) {
    errorText.value = err?.msg || err?.message || '加载巡检任务失败'
  } finally {
    loading.value = false
  }
}

function onPickProject() {
  if (projects.value.length <= 1)
    return
  uni.showActionSheet({
    itemList: projects.value.map(p => p.name),
    success: (res) => {
      const picked = projects.value[res.tapIndex]
      if (picked && picked.id !== projectId.value) {
        projectId.value = picked.id
        setSelectedProjectId(picked.id)
        activeTaskId.value = ''
        void loadTasks()
      }
    },
  })
}

function switchStatusFilter(next: typeof statusFilter.value) {
  if (statusFilter.value === next)
    return
  statusFilter.value = next
  void loadTasks()
}

function toggleAssigneeMode() {
  assigneeMode.value = assigneeMode.value === 'MINE' ? 'ALL' : 'MINE'
  void loadTasks()
}

// ---------- 点位现场执行弹窗 ----------
const executeOpen = ref(false)
const executingPoint = ref<TaskPoint | null>(null)
const submittingPoint = ref(false)
const uploadingPhoto = ref(false)

interface ItemDraft {
  item: InspectionItem
  itemResult: 'ABNORMAL' | 'NORMAL'
  recordedValue: string
  textValue: string
  multiSelected: string[]
}

const pointForm = reactive({
  result: 'NORMAL' as 'EXCEPTION' | 'NORMAL',
  description: '',
  verifyCode: '',
  verifyLat: undefined as number | undefined,
  verifyLng: undefined as number | undefined,
  attachmentIds: [] as string[],
  items: [] as ItemDraft[],
  commandKey: '',
})

const hasAbnormalItem = computed(() =>
  pointForm.items.some(d => d.itemResult === 'ABNORMAL'),
)

const effectiveMinPhotos = computed(() => {
  const pt = executingPoint.value
  if (!pt)
    return 0
  let need = pt.minPhotoCount || 0
  if (pt.verifyMethod === 'PHOTO')
    need = Math.max(need, 1)
  if (pointForm.items.some(d => d.item.photoRequired))
    need = Math.max(need, 1)
  return need
})

function openPointExecution(point: TaskPoint) {
  const task = activeTask.value
  if (!task || !taskActionable(task)) {
    uni.showToast({ title: '当前任务状态不可填报', icon: 'none' })
    return
  }
  if (!task.mine) {
    uni.showToast({ title: '仅任务执行人可现场提交（可先转派给自己）', icon: 'none' })
    return
  }
  if (isPointLocked(point)) {
    uni.showToast({ title: `请先按顺序完成「${nextPendingPoint.value?.pointName || '前置点位'}」`, icon: 'none' })
    return
  }
  executingPoint.value = point
  pointForm.result = point.result ?? 'NORMAL'
  pointForm.description = point.description ?? ''
  pointForm.verifyCode = point.verifyCode ?? ''
  pointForm.verifyLat = undefined
  pointForm.verifyLng = undefined
  pointForm.attachmentIds = [...(point.attachmentIds ?? [])]
  pointForm.commandKey = propertyCommandKey()

  const prevByItemId = new Map((point.resultItems ?? []).map(ri => [ri.itemId, ri]))
  pointForm.items = (point.effectiveItems ?? []).map((item) => {
    const prev = prevByItemId.get(item.id)
    const textVal = prev?.textValue ?? ''
    return {
      item,
      itemResult: (prev?.itemResult === 'ABNORMAL' ? 'ABNORMAL' : 'NORMAL') as 'ABNORMAL' | 'NORMAL',
      recordedValue: prev?.recordedValue == null ? '' : String(prev.recordedValue),
      textValue: textVal,
      multiSelected: item.inputType === 'MULTI_SELECT' && textVal
        ? textVal.split(/[,，]/).map(s => s.trim()).filter(Boolean)
        : [],
    }
  })
  executeOpen.value = true
}

function onNumericChange(draft: ItemDraft) {
  const raw = draft.recordedValue.trim()
  if (!raw)
    return
  const num = Number(raw)
  if (Number.isNaN(num))
    return
  const min = draft.item.minVal == null ? null : Number(draft.item.minVal)
  const max = draft.item.maxVal == null ? null : Number(draft.item.maxVal)
  const out = (min !== null && num < min) || (max !== null && num > max)
  draft.itemResult = out ? 'ABNORMAL' : 'NORMAL'
  if (out)
    pointForm.result = 'EXCEPTION'
}

function setDraftItemResult(draft: ItemDraft, val: 'ABNORMAL' | 'NORMAL') {
  draft.itemResult = val
  if (val === 'ABNORMAL')
    pointForm.result = 'EXCEPTION'
}

function toggleMultiOption(draft: ItemDraft, option: string) {
  const idx = draft.multiSelected.indexOf(option)
  if (idx >= 0)
    draft.multiSelected.splice(idx, 1)
  else
    draft.multiSelected.push(option)
  draft.textValue = draft.multiSelected.join(',')
}

function scanQrForPoint() {
  uni.scanCode({
    onlyFromCamera: false,
    success: (res) => {
      pointForm.verifyCode = (res.result || '').trim()
      uni.showToast({ title: '已读取二维码', icon: 'success' })
    },
    fail: () => {
      uni.showToast({ title: '当前环境不支持相机扫码，可在下方手动输入编码', icon: 'none' })
    },
  })
}

function readNfcForPoint() {
  // #ifdef MP-WEIXIN
  const adapter = typeof wx !== 'undefined' && (wx as any).getNFCAdapter ? (wx as any).getNFCAdapter() : null
  if (adapter) {
    uni.showToast({ title: '请将手机贴近NFC标签...', icon: 'none' })
    adapter.onDiscovered((res: any) => {
      const uid = res?.id ? Array.from(new Uint8Array(res.id)).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase() : ''
      if (uid) {
        pointForm.verifyCode = uid
        uni.showToast({ title: `已感应NFC: ${uid}`, icon: 'success' })
      }
      adapter.stopDiscovery?.()
    })
    adapter.startDiscovery({ fail: () => uni.showToast({ title: 'NFC启动失败，可手动输入标签ID', icon: 'none' }) })
    return
  }
  // #endif
  uni.showToast({ title: '当前环境请在下方输入框录入NFC标签ID', icon: 'none' })
}

function fetchGpsForPoint() {
  uni.getLocation({
    type: 'gcj02',
    success: (res) => {
      pointForm.verifyLat = Number(res.latitude.toFixed(7))
      pointForm.verifyLng = Number(res.longitude.toFixed(7))
      uni.showToast({ title: '定位成功', icon: 'success' })
    },
    fail: () => {
      uni.showToast({ title: '定位失败，请检查定位权限', icon: 'none' })
    },
  })
}

async function chooseAndUploadPhotos() {
  if (uploadingPhoto.value)
    return
  uni.chooseImage({
    count: Math.max(1, 6 - pointForm.attachmentIds.length),
    sizeType: ['compressed'],
    sourceType: ['camera', 'album'],
    success: async (res) => {
      uploadingPhoto.value = true
      try {
        for (const path of res.tempFilePaths) {
          const url = await uploadFile(path, 'inspection')
          pointForm.attachmentIds.push(url)
        }
        uni.showToast({ title: '照片已上传', icon: 'success' })
      } catch (err: any) {
        uni.showToast({ title: err?.message || '上传失败', icon: 'none' })
      } finally {
        uploadingPhoto.value = false
      }
    },
  })
}

function removePhoto(idx: number) {
  pointForm.attachmentIds.splice(idx, 1)
}

async function submitPointResult() {
  const task = activeTask.value
  const point = executingPoint.value
  if (!task || !point || submittingPoint.value)
    return

  const finalResult: 'EXCEPTION' | 'NORMAL' = hasAbnormalItem.value ? 'EXCEPTION' : pointForm.result
  if (finalResult === 'EXCEPTION' && !pointForm.description.trim()) {
    uni.showToast({ title: '异常点位必须填写问题说明', icon: 'none' })
    return
  }
  if (point.verifyMethod === 'QR_CODE' && !pointForm.verifyCode.trim()) {
    uni.showToast({ title: '请先扫码或输入点位二维码', icon: 'none' })
    return
  }
  if (point.verifyMethod === 'NFC' && !pointForm.verifyCode.trim()) {
    uni.showToast({ title: '请先感应或输入NFC标签ID', icon: 'none' })
    return
  }
  if (point.verifyMethod === 'GPS' && (pointForm.verifyLat == null || pointForm.verifyLng == null)) {
    uni.showToast({ title: '请先获取当前GPS定位', icon: 'none' })
    return
  }
  if (effectiveMinPhotos.value > 0 && pointForm.attachmentIds.length < effectiveMinPhotos.value) {
    uni.showToast({ title: `需至少上传 ${effectiveMinPhotos.value} 张现场照片`, icon: 'none' })
    return
  }

  const items: ResultItemSubmission[] = pointForm.items.map((draft) => {
    const valNum = draft.recordedValue.trim() ? Number(draft.recordedValue) : undefined
    return {
      itemId: draft.item.id,
      itemResult: draft.itemResult,
      recordedValue: draft.item.inputType === 'NUMBER' && valNum !== undefined && !Number.isNaN(valNum) ? valNum : undefined,
      textValue: draft.textValue.trim() || undefined,
    }
  })

  submittingPoint.value = true
  try {
    const updated = await submitInspectionResults(
      projectId.value,
      task.id,
      {
        results: [
          {
            pointId: point.pointId,
            result: finalResult,
            description: pointForm.description.trim() || undefined,
            attachmentIds: pointForm.attachmentIds,
            verifyCode: pointForm.verifyCode.trim() || undefined,
            verifyLat: pointForm.verifyLat,
            verifyLng: pointForm.verifyLng,
            items,
          },
        ],
      },
      pointForm.commandKey,
    )
    const idx = tasks.value.findIndex(t => t.id === updated.id)
    if (idx >= 0)
      tasks.value[idx] = updated
    executeOpen.value = false
    uni.showToast({
      title: updated.status === 'PENDING_REVIEW'
        ? '已提交，任务进入待审核'
        : updated.status === 'COMPLETED'
          ? '本轮巡检全部完成'
          : '点位结果已提交',
      icon: 'success',
    })
  } catch {
    /* 错误提示由 http 拦截器处理，保留表单供修正重提 */
  } finally {
    submittingPoint.value = false
  }
}

// ---------- 转派 / 审核 / 异常转工单 ----------
const transferOpen = ref(false)
const transferAssigneeId = ref('')
const transferReason = ref('')
const transferring = ref(false)

function openTransferModal() {
  if (!activeTask.value?.canTransfer)
    return
  transferAssigneeId.value = executorCandidates.value[0]?.id ?? ''
  transferReason.value = ''
  transferOpen.value = true
}

async function submitTransfer() {
  if (!activeTask.value || transferring.value)
    return
  if (!transferAssigneeId.value || !transferReason.value.trim()) {
    uni.showToast({ title: '请选择代班人员并填写转派原因', icon: 'none' })
    return
  }
  transferring.value = true
  try {
    const updated = await transferInspectionTask(
      projectId.value,
      activeTask.value.id,
      { toAssigneeId: transferAssigneeId.value, reason: transferReason.value.trim() },
      propertyCommandKey(),
    )
    transferOpen.value = false
    const idx = tasks.value.findIndex(t => t.id === updated.id)
    if (idx >= 0)
      tasks.value[idx] = updated
    uni.showToast({ title: '任务已转派', icon: 'success' })
  } finally {
    transferring.value = false
  }
}

const reviewOpen = ref(false)
const reviewApproved = ref(true)
const reviewRemark = ref('')
const reviewing = ref(false)

function openReviewModal() {
  if (!activeTask.value?.canReview)
    return
  reviewApproved.value = true
  reviewRemark.value = ''
  reviewOpen.value = true
}

async function submitReview() {
  if (!activeTask.value || reviewing.value)
    return
  if (!reviewApproved.value && !reviewRemark.value.trim()) {
    uni.showToast({ title: '驳回重检请填写审核意见', icon: 'none' })
    return
  }
  reviewing.value = true
  try {
    const updated = await reviewInspectionTask(
      projectId.value,
      activeTask.value.id,
      { approved: reviewApproved.value, remark: reviewRemark.value.trim() || undefined },
      propertyCommandKey(),
    )
    reviewOpen.value = false
    const idx = tasks.value.findIndex(t => t.id === updated.id)
    if (idx >= 0)
      tasks.value[idx] = updated
    uni.showToast({ title: reviewApproved.value ? '审核通过' : '已驳回重检', icon: 'success' })
  } finally {
    reviewing.value = false
  }
}

const convertOpen = ref(false)
const convertingPoint = ref<TaskPoint | null>(null)
const convertAssigneeId = ref('')
const convertRemark = ref('')
const converting = ref(false)

function openConvertModal(point: TaskPoint) {
  if (!point.resultId)
    return
  convertingPoint.value = point
  const list = workOrderCandidates.value.length > 0 ? workOrderCandidates.value : executorCandidates.value
  convertAssigneeId.value = list[0]?.id ?? ''
  convertRemark.value = point.description || ''
  convertOpen.value = true
}

async function submitConvert() {
  const pt = convertingPoint.value
  if (!pt?.resultId || converting.value)
    return
  if (!convertAssigneeId.value) {
    uni.showToast({ title: '请选择整改执行人', icon: 'none' })
    return
  }
  converting.value = true
  try {
    const res = await convertInspectionResult(
      projectId.value,
      pt.resultId,
      { assigneeId: convertAssigneeId.value, remark: convertRemark.value.trim() || undefined },
      propertyCommandKey(),
    )
    convertOpen.value = false
    uni.showToast({ title: `已转工单 ${res.workOrder.workOrderNo}`, icon: 'success' })
    await loadTasks()
  } finally {
    converting.value = false
  }
}

onLoad((options: Record<string, string> | undefined) => {
  if (options?.mode === 'ALL' || options?.mode === 'MINE') {
    explicitMode.value = options.mode
    assigneeMode.value = options.mode
  }
})

onShow(() => {
  void initAndLoad()
})
</script>

<template>
  <view class="prop-page">
    <view class="content">
      <!-- 顶部项目与人员栏 -->
      <view class="prop-topbar">
        <view class="project-chip" @click="onPickProject">
          <text class="project-chip-text">{{ activeProject?.name || '选择项目' }}</text>
          <view v-if="projects.length > 1" class="i-lucide-chevron-down ic-25" />
        </view>
        <view class="prop-row scope-actions">
          <text class="staff-name">{{ employeeName || '巡检员' }}</text>
          <text class="scope-toggle" @click="toggleAssigneeMode">
            {{ assigneeMode === 'MINE' ? '仅看我的' : '全部任务' }}
          </text>
        </view>
      </view>

      <!-- 状态筛选条 -->
      <view class="prop-filter-bar">
        <view
          v-for="tab in [
            { key: 'OPEN', label: '待处理' },
            { key: 'PENDING_REVIEW', label: '待审核' },
            { key: 'COMPLETED', label: '已完成' },
            { key: 'MISSED', label: '漏检' },
          ]"
          :key="tab.key"
          class="prop-filter-pill"
          :class="{ active: statusFilter === tab.key }"
          @click="switchStatusFilter(tab.key as any)"
        >
          {{ tab.label }}
        </view>
      </view>

      <!-- 未登录或异常态 -->
      <view v-if="errorText" class="prop-state-card">
        <view class="state-title">
          {{ errorText }}
        </view>
        <view v-if="!tokenStore.hasLogin" class="prop-btn primary state-btn" @click="toLoginPage()">
          前往登录
        </view>
        <view v-else class="prop-btn primary state-btn" @click="initAndLoad()">
          重新加载
        </view>
      </view>

      <view v-else-if="loading && tasks.length === 0" class="prop-state-card">
        <text>正在加载巡检任务...</text>
      </view>

      <view v-else-if="!activeTask" class="prop-state-card">
        <text>当前筛选下暂无巡检任务</text>
      </view>

      <template v-else>
        <!-- 巡检概要 -->
        <view class="prop-card inspection-summary">
          <view class="prop-row prop-between">
            <view class="eyebrow">
              {{ activeTask.taskNo }}
              <text v-if="activeTask.windowLabel"> · {{ activeTask.windowLabel }}</text>
            </view>
            <view class="pill" :class="statusPillTone(activeTask.status)">
              {{ inspectionTaskStatusNames[activeTask.status] || activeTask.status }}
            </view>
          </view>
          <view class="summary-title">
            {{ activeTask.planName }}
          </view>
          <view class="meta-tags">
            <text class="mini-tag">执行人：{{ activeTask.assigneeName || activeTask.assigneeId }}</text>
            <text class="mini-tag" :class="{ warn: activeTask.overdue }">
              截止 {{ formatDue(activeTask.dueAt) }}{{ activeTask.overdue ? ' (已超时)' : '' }}
            </text>
            <text v-if="activeTask.requireSequence" class="mini-tag info">按序打卡</text>
            <text v-if="activeTask.reviewRequired" class="mini-tag info">异常需审</text>
          </view>

          <view v-if="activeTask.reviewStatus === 'REJECTED' && activeTask.reviewRemark" class="reject-tip">
            审核驳回意见：{{ activeTask.reviewRemark }}
          </view>

          <view class="progress-number">
            <view class="progress-value">
              {{ activeTask.completedPoints }}<text class="progress-denom">/ {{ activeTask.totalPoints }}</text>
            </view>
            <view class="progress-caption">
              已检查点位
            </view>
          </view>
          <view class="segments-progress">
            <view
              v-for="pt in activeTask.points"
              :key="pt.pointId"
              class="segment-bar"
              :class="pt.result === 'EXCEPTION' ? 'abnormal' : pt.result === 'NORMAL' ? 'normal' : 'empty'"
            />
          </view>
          <view class="progress-legend">
            <view>正常 <text class="legend-b">{{ activeTask.completedPoints - activeTask.exceptionCount }}</text></view>
            <view class="red-text">
              异常 <text class="legend-b">{{ activeTask.exceptionCount }}</text>
            </view>
            <view>未检 <text class="legend-b">{{ activeTask.totalPoints - activeTask.completedPoints }}</text></view>
          </view>

          <view v-if="activeTask.canTransfer || activeTask.canReview" class="task-ops">
            <view v-if="activeTask.canTransfer" class="op-btn" @click="openTransferModal">
              临时转派/代班
            </view>
            <view v-if="activeTask.canReview" class="op-btn primary" @click="openReviewModal">
              审核异常任务
            </view>
          </view>
        </view>

        <!-- 异常点位列表（支持直接转整改工单） -->
        <view v-for="ep in exceptionPoints" :key="`exc-${ep.pointId}`" class="exception">
          <view class="prop-row prop-between no-gap">
            <view class="exception-title">
              <view class="i-lucide-triangle-alert ic-29" />
              <text>{{ ep.pointName }} 异常</text>
            </view>
            <view class="exception-status">
              {{ ep.workOrderNo ? ep.workOrderNo : '待转工单' }}
            </view>
          </view>
          <view class="exception-desc">
            {{ ep.description || '未填写说明' }}
          </view>
          <view class="prop-row prop-between no-gap exception-footer">
            <view class="exception-time">
              {{ formatDue(ep.occurredAt) }}
            </view>
            <view v-if="!ep.workOrderId && ep.resultId" class="exception-link" @click="openConvertModal(ep)">
              <text>发起整改工单</text>
              <view class="i-lucide-chevron-right ic-25" />
            </view>
          </view>
        </view>

        <!-- 检查点清单 -->
        <view class="next-section">
          <view class="prop-section-title">
            <text class="title-text">巡检点位清单</text>
            <view class="more">
              {{ activeTask.completedPoints }} / {{ activeTask.totalPoints }}
            </view>
          </view>
          <view
            v-for="pt in activeTask.points"
            :key="pt.pointId"
            class="next-point point-row"
            :class="{ locked: isPointLocked(pt), done: Boolean(pt.result) }"
            @click="openPointExecution(pt)"
          >
            <view class="point-icon" :class="{ exc: pt.result === 'EXCEPTION' }">
              <view
                :class="pt.verifyMethod === 'NFC' ? 'i-lucide-nfc ic-46'
                  : pt.verifyMethod === 'GPS' ? 'i-lucide-map-pin ic-46'
                    : pt.verifyMethod === 'PHOTO' ? 'i-lucide-camera ic-46'
                      : 'i-lucide-scan-line ic-46'"
              />
            </view>
            <view class="point-main">
              <view class="point-name">
                {{ pt.sortNo }}. {{ pt.pointName }}
              </view>
              <view class="point-desc">
                {{ pt.pointCode }} · {{ pt.location }}
              </view>
              <view class="point-sub">
                {{ verifyMethodNames[pt.verifyMethod] || pt.verifyMethod }}
                <text v-if="pt.minPhotoCount > 0"> · 至少{{ pt.minPhotoCount }}张照</text>
                <text v-if="pt.effectiveItems?.length"> · {{ pt.effectiveItems.length }}项标准</text>
                <text v-if="isPointLocked(pt)"> · 需按序前置打卡</text>
              </view>
            </view>
            <view class="point-status">
              <text
                class="status-badge"
                :class="pt.result === 'EXCEPTION' ? 'bad' : pt.result === 'NORMAL' ? 'ok' : 'todo'"
              >
                {{ pt.result === 'EXCEPTION' ? '异常' : pt.result === 'NORMAL' ? '正常' : '去检查' }}
              </text>
            </view>
          </view>
        </view>

        <!-- 其他同筛选下任务快速切换 -->
        <view v-if="otherTasks.length > 0" class="other-box">
          <view class="other-label">
            切换其他任务 ({{ otherTasks.length }})
          </view>
          <view
            v-for="ot in otherTasks"
            :key="ot.id"
            class="other-task"
            @click="activeTaskId = ot.id"
          >
            <view class="prop-row prop-between other-main">
              <view class="other-name">
                {{ ot.planName }}
                <text v-if="ot.windowLabel">({{ ot.windowLabel }})</text>
              </view>
              <view class="other-progress">
                {{ ot.completedPoints }} / {{ ot.totalPoints }}
              </view>
            </view>
            <view class="other-time">
              {{ ot.taskNo }} · 截止 {{ formatDue(ot.dueAt) }} · {{ inspectionTaskStatusNames[ot.status] || ot.status }}
            </view>
          </view>
        </view>

        <view v-if="taskActionable(activeTask) && nextPendingPoint && activeTask.mine" class="inspection-action">
          <view class="prop-btn primary action-btn" @click="openPointExecution(nextPendingPoint)">
            <view class="i-lucide-scan-line ic-35" />
            <text>开始下一检查点：{{ nextPendingPoint.pointName }}</text>
          </view>
        </view>
      </template>
    </view>

    <!-- 点位现场执行弹窗 -->
    <view v-if="executeOpen && executingPoint" class="prop-sheet-mask" @click.self="executeOpen = false">
      <scroll-view scroll-y class="prop-sheet-panel">
        <view class="sheet-header">
          <view>
            <view class="sheet-title">
              {{ executingPoint.sortNo }}. {{ executingPoint.pointName }}
            </view>
            <view class="sheet-sub">
              {{ executingPoint.pointCode }} · {{ executingPoint.location }}
            </view>
          </view>
          <view class="sheet-close" @click="executeOpen = false">
            关闭
          </view>
        </view>

        <!-- 1. 现场核验区 -->
        <view class="sheet-section">
          <view class="sec-label">
            现场核验（{{ verifyMethodNames[executingPoint.verifyMethod] || executingPoint.verifyMethod }}）
          </view>
          <template v-if="executingPoint.verifyMethod === 'QR_CODE'">
            <view class="verify-row">
              <view class="verify-btn" @click="scanQrForPoint">
                <view class="i-lucide-scan-line ic-31" />
                <text>扫码核销</text>
              </view>
              <input
                v-model="pointForm.verifyCode"
                class="verify-input"
                placeholder="或手动录入点位二维码内容"
              >
            </view>
          </template>
          <template v-else-if="executingPoint.verifyMethod === 'NFC'">
            <view class="verify-row">
              <view class="verify-btn" @click="readNfcForPoint">
                <view class="i-lucide-nfc ic-31" />
                <text>感应NFC</text>
              </view>
              <input
                v-model="pointForm.verifyCode"
                class="verify-input"
                placeholder="贴近NFC或录入标签UID"
              >
            </view>
          </template>
          <template v-else-if="executingPoint.verifyMethod === 'GPS'">
            <view class="verify-row">
              <view class="verify-btn" @click="fetchGpsForPoint">
                <view class="i-lucide-map-pin ic-31" />
                <text>获取定位</text>
              </view>
              <text class="gps-text">
                {{ pointForm.verifyLat != null ? `${pointForm.verifyLat}, ${pointForm.verifyLng}` : '尚未定位' }}
              </text>
            </view>
          </template>
          <template v-else>
            <view class="gps-text">
              本点位要求现场拍照核验，请在下方至少上传 {{ effectiveMinPhotos }} 张现场照片
            </view>
          </template>
        </view>

        <!-- 2. 检查项明细 -->
        <view v-if="pointForm.items.length > 0" class="sheet-section">
          <view class="sec-label">
            检查标准细项 ({{ pointForm.items.length }})
          </view>
          <view v-for="draft in pointForm.items" :key="draft.item.id" class="item-card">
            <view class="item-head">
              <text class="item-name">{{ draft.item.name }}</text>
              <text v-if="draft.item.photoRequired" class="item-badge">必拍照</text>
            </view>

            <view v-if="draft.item.inputType === 'NUMBER'" class="item-body">
              <view class="num-row">
                <input
                  v-model="draft.recordedValue"
                  type="digit"
                  class="verify-input"
                  :placeholder="`输入数值 ${draft.item.unit || ''}`"
                  @input="onNumericChange(draft)"
                >
                <text class="range-hint">
                  标准 {{ draft.item.minVal ?? '-∞' }} ~ {{ draft.item.maxVal ?? '+∞' }} {{ draft.item.unit || '' }}
                </text>
              </view>
              <text v-if="draft.itemResult === 'ABNORMAL'" class="warn-line">超出阈值，自动判为异常</text>
            </view>

            <view v-else-if="draft.item.inputType === 'TEXT'" class="item-body">
              <input v-model="draft.textValue" class="verify-input" placeholder="填写检查记录">
              <view class="chip-row">
                <view
                  class="chip"
                  :class="{ selected: draft.itemResult === 'NORMAL' }"
                  @click="setDraftItemResult(draft, 'NORMAL')"
                >
                  正常
                </view>
                <view
                  class="chip bad"
                  :class="{ selected: draft.itemResult === 'ABNORMAL' }"
                  @click="setDraftItemResult(draft, 'ABNORMAL')"
                >
                  异常
                </view>
              </view>
            </view>

            <view v-else-if="draft.item.inputType === 'SELECT'" class="item-body">
              <view class="chip-row">
                <view
                  v-for="opt in parseOptions(draft.item.optionsJson)"
                  :key="opt"
                  class="chip"
                  :class="{ selected: draft.textValue === opt }"
                  @click="draft.textValue = opt"
                >
                  {{ opt }}
                </view>
              </view>
              <view class="chip-row">
                <view
                  class="chip"
                  :class="{ selected: draft.itemResult === 'NORMAL' }"
                  @click="setDraftItemResult(draft, 'NORMAL')"
                >
                  正常
                </view>
                <view
                  class="chip bad"
                  :class="{ selected: draft.itemResult === 'ABNORMAL' }"
                  @click="setDraftItemResult(draft, 'ABNORMAL')"
                >
                  异常
                </view>
              </view>
            </view>

            <view v-else-if="draft.item.inputType === 'MULTI_SELECT'" class="item-body">
              <view class="chip-row">
                <view
                  v-for="opt in parseOptions(draft.item.optionsJson)"
                  :key="opt"
                  class="chip"
                  :class="{ selected: draft.multiSelected.includes(opt) }"
                  @click="toggleMultiOption(draft, opt)"
                >
                  {{ opt }}
                </view>
              </view>
              <view class="chip-row">
                <view
                  class="chip"
                  :class="{ selected: draft.itemResult === 'NORMAL' }"
                  @click="setDraftItemResult(draft, 'NORMAL')"
                >
                  正常
                </view>
                <view
                  class="chip bad"
                  :class="{ selected: draft.itemResult === 'ABNORMAL' }"
                  @click="setDraftItemResult(draft, 'ABNORMAL')"
                >
                  异常
                </view>
              </view>
            </view>

            <view v-else class="chip-row">
              <view
                class="chip"
                :class="{ selected: draft.itemResult === 'NORMAL' }"
                @click="setDraftItemResult(draft, 'NORMAL')"
              >
                正常
              </view>
              <view
                class="chip bad"
                :class="{ selected: draft.itemResult === 'ABNORMAL' }"
                @click="setDraftItemResult(draft, 'ABNORMAL')"
              >
                异常
              </view>
            </view>
          </view>
        </view>

        <!-- 3. 总体结论、异常说明与现场拍照 -->
        <view class="sheet-section">
          <view class="sec-label">
            点位巡检结论
          </view>
          <view class="chip-row">
            <view
              class="chip"
              :class="{ selected: !hasAbnormalItem && pointForm.result === 'NORMAL', disabled: hasAbnormalItem }"
              @click="!hasAbnormalItem && (pointForm.result = 'NORMAL')"
            >
              正常通过
            </view>
            <view
              class="chip bad"
              :class="{ selected: hasAbnormalItem || pointForm.result === 'EXCEPTION' }"
              @click="pointForm.result = 'EXCEPTION'"
            >
              存在异常
            </view>
          </view>

          <textarea
            v-model="pointForm.description"
            class="desc-area"
            :placeholder="hasAbnormalItem || pointForm.result === 'EXCEPTION' ? '必填：请描述现场发现的异常情况' : '选填：补充现场情况'"
          />

          <view class="sec-label">
            现场照片（{{ pointForm.attachmentIds.length }} / 6
            <text v-if="effectiveMinPhotos > 0"> · 最少 {{ effectiveMinPhotos }} 张</text>）
          </view>
          <view class="photo-grid">
            <view v-for="(url, idx) in pointForm.attachmentIds" :key="url" class="photo-thumb">
              <image :src="url" mode="aspectFill" class="thumb-img" />
              <view class="thumb-del" @click="removePhoto(idx)">
                ×
              </view>
            </view>
            <view v-if="pointForm.attachmentIds.length < 6" class="photo-add" @click="chooseAndUploadPhotos">
              <view class="i-lucide-camera ic-35" />
              <text>{{ uploadingPhoto ? '上传中' : '拍照' }}</text>
            </view>
          </view>
        </view>

        <view class="sheet-footer">
          <view class="prop-btn primary action-btn" @click="submitPointResult">
            {{ submittingPoint ? '提交中...' : '确认提交本点位' }}
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 临时转派弹窗 -->
    <view v-if="transferOpen" class="prop-sheet-mask" @click.self="transferOpen = false">
      <view class="prop-dialog-card">
        <view class="sheet-title">
          临时转派 / 代班
        </view>
        <view class="sec-label mt-sec">
          选择代班人员
        </view>
        <view class="chip-row">
          <view
            v-for="cand in executorCandidates"
            :key="cand.id"
            class="chip"
            :class="{ selected: transferAssigneeId === cand.id }"
            @click="transferAssigneeId = cand.id"
          >
            {{ cand.name }}
          </view>
        </view>
        <textarea v-model="transferReason" class="desc-area" placeholder="必填：说明转派/代班原因" />
        <view class="dialog-btns">
          <view class="op-btn" @click="transferOpen = false">
            取消
          </view>
          <view class="op-btn primary" @click="submitTransfer">
            {{ transferring ? '提交中...' : '确认转派' }}
          </view>
        </view>
      </view>
    </view>

    <!-- 异常任务审核弹窗 -->
    <view v-if="reviewOpen" class="prop-sheet-mask" @click.self="reviewOpen = false">
      <view class="prop-dialog-card">
        <view class="sheet-title">
          审核异常任务
        </view>
        <view class="chip-row mt-sec">
          <view class="chip" :class="{ selected: reviewApproved }" @click="reviewApproved = true">
            通过完结
          </view>
          <view class="chip bad" :class="{ selected: !reviewApproved }" @click="reviewApproved = false">
            驳回重检
          </view>
        </view>
        <textarea v-model="reviewRemark" class="desc-area" placeholder="审核意见（驳回重检时必填）" />
        <view class="dialog-btns">
          <view class="op-btn" @click="reviewOpen = false">
            取消
          </view>
          <view class="op-btn primary" @click="submitReview">
            {{ reviewing ? '提交中...' : '确认审核' }}
          </view>
        </view>
      </view>
    </view>

    <!-- 异常转整改工单弹窗 -->
    <view v-if="convertOpen" class="prop-sheet-mask" @click.self="convertOpen = false">
      <view class="prop-dialog-card">
        <view class="sheet-title">
          异常转整改工单
        </view>
        <view class="sec-label mt-sec">
          选择整改执行人
        </view>
        <view class="chip-row">
          <view
            v-for="cand in (workOrderCandidates.length ? workOrderCandidates : executorCandidates)"
            :key="cand.id"
            class="chip"
            :class="{ selected: convertAssigneeId === cand.id }"
            @click="convertAssigneeId = cand.id"
          >
            {{ cand.name }}
          </view>
        </view>
        <textarea v-model="convertRemark" class="desc-area" placeholder="转单说明（选填）" />
        <view class="dialog-btns">
          <view class="op-btn" @click="convertOpen = false">
            取消
          </view>
          <view class="op-btn primary" @click="submitConvert">
            {{ converting ? '派单中...' : '确认派发' }}
          </view>
        </view>
      </view>
    </view>

    <StaffTabbar active-action="inspection" />
  </view>
</template>

<style lang="scss" scoped>
@import '../styles/property-theme.scss';

.content {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  padding: 24rpx 28rpx 24rpx;
  padding-bottom: calc(124rpx + env(safe-area-inset-bottom) + 24rpx);
  min-height: 100vh;
  box-sizing: border-box;
}

.scope-actions {
  gap: 14rpx;
}

.staff-name {
  font-size: 24rpx;
  color: #475569;
}

.scope-toggle {
  color: #1e40af;
  background: #eff6ff;
  border: 2rpx solid #bfdbfe;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  font-weight: 500;
}

.summary-title {
  font-size: 32rpx;
  line-height: 46rpx;
  font-weight: 700;
  color: #0f172a;
  margin-top: 10rpx;
}

.meta-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 10rpx;
}

.mini-tag {
  font-size: 21rpx;
  color: #475569;
  background: #f1f5f9;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;

  &.warn {
    color: #b91c1c;
    background: #fee2e2;
  }
  &.info {
    color: #1e40af;
    background: #eff6ff;
  }
}

.reject-tip {
  margin-top: 12rpx;
  padding: 12rpx 16rpx;
  border-radius: 12rpx;
  background: #fee2e2;
  color: #b91c1c;
  font-size: 23rpx;
}

.progress-number {
  display: flex;
  align-items: baseline;
  gap: 16rpx;
  margin-top: 18rpx;
}

.progress-value {
  font-size: 58rpx;
  line-height: 66rpx;
  color: #1e40af;
  font-weight: 700;
  font-variant-numeric: tabular-nums;

  .progress-denom {
    font-size: 30rpx;
    color: #64748b;
    font-weight: 400;
    margin-left: 8rpx;
  }
}

.progress-caption {
  font-size: 23rpx;
  color: #64748b;
}

.segments-progress {
  display: flex;
  gap: 8rpx;
  margin-top: 16rpx;
}

.segment-bar {
  height: 12rpx;
  flex: 1;
  border-radius: 6rpx;

  &.normal {
    background: #2563eb;
  }
  &.abnormal {
    background: #dc2626;
  }
  &.empty {
    background: #e2e8f0;
  }
}

.progress-legend {
  display: flex;
  justify-content: space-between;
  margin-top: 14rpx;
  font-size: 23rpx;
  color: #64748b;
}

.legend-b {
  font-weight: 600;
  color: #0f172a;
}

.task-ops {
  display: flex;
  gap: 14rpx;
  margin-top: 18rpx;
  padding-top: 16rpx;
  border-top: 2rpx solid #f1f5f9;
}

.op-btn {
  flex: 1;
  text-align: center;
  padding: 16rpx 20rpx;
  border-radius: 14rpx;
  border: 2rpx solid #cbd5e1;
  font-size: 25rpx;
  color: #1e293b;
  background: #ffffff;

  &.primary {
    background: linear-gradient(135deg, #1e40af 0%, #2563eb 100%);
    border-color: #1e40af;
    color: #ffffff;
    font-weight: 600;
  }
}

.exception {
  background: #fef2f2;
  border: 2rpx solid #fecaca;
  border-radius: 18rpx;
  padding: 20rpx 22rpx;
}

.exception-title {
  font-size: 25rpx;
  color: #b91c1c;
  display: flex;
  align-items: center;
  gap: 10rpx;
  font-weight: 600;
}

.exception-status {
  font-size: 22rpx;
  color: #b91c1c;
  background: #fee2e2;
  border-radius: 8rpx;
  padding: 4rpx 12rpx;
}

.exception-desc {
  font-size: 25rpx;
  margin-top: 10rpx;
  color: #1e293b;
}

.exception-footer {
  margin-top: 12rpx;
}
.exception-time {
  font-size: 22rpx;
  color: #64748b;
}
.exception-link {
  font-size: 23rpx;
  color: #b91c1c;
  display: flex;
  align-items: center;
  gap: 6rpx;
  font-weight: 600;
}

.next-section {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.next-point {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 20rpx;
  background: #ffffff;
  border: 2rpx solid #cbd5e1;
  border-radius: 18rpx;
  box-shadow: 0 2rpx 10rpx rgba(15, 23, 42, 0.03);

  &.locked {
    opacity: 0.55;
  }
  &.done {
    border-color: #e2e8f0;
  }
}

.point-icon {
  background: #eff6ff;
  color: #1e40af;
  width: 72rpx;
  height: 72rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 16rpx;
  flex: none;

  &.exc {
    background: #fee2e2;
    color: #b91c1c;
  }
}

.point-main {
  flex: 1;
  min-width: 0;
}

.point-name {
  font-size: 27rpx;
  line-height: 38rpx;
  font-weight: 600;
  color: #0f172a;
}

.point-desc {
  font-size: 22rpx;
  color: #64748b;
  margin-top: 4rpx;
}

.point-sub {
  font-size: 21rpx;
  color: #1e40af;
  margin-top: 4rpx;
}

.status-badge {
  font-size: 22rpx;
  padding: 6rpx 14rpx;
  border-radius: 10rpx;

  &.ok {
    background: #ccfbf1;
    color: #0f766e;
  }
  &.bad {
    background: #fee2e2;
    color: #b91c1c;
  }
  &.todo {
    background: #1e40af;
    color: #ffffff;
  }
}

.other-box {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.other-label {
  font-size: 22rpx;
  color: #64748b;
}
.other-task {
  padding: 18rpx 22rpx;
  background: #ffffff;
  border: 2rpx solid #e2e8f0;
  border-radius: 18rpx;
}
.other-main {
  margin-top: 4rpx;
}
.other-name {
  font-size: 25rpx;
  font-weight: 500;
  color: #0f172a;
}
.other-progress {
  font-size: 24rpx;
  color: #475569;
  font-weight: 500;
}
.other-time {
  font-size: 21rpx;
  color: #64748b;
  margin-top: 6rpx;
}

.inspection-action {
  padding-bottom: 16rpx;
  .action-btn {
    width: 100%;
  }
}

.sheet-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: 18rpx;
  border-bottom: 2rpx solid #e2e8f0;
}

.sheet-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #0f172a;
}
.sheet-sub {
  font-size: 23rpx;
  color: #64748b;
  margin-top: 4rpx;
}
.sheet-close {
  font-size: 26rpx;
  color: #1e40af;
  padding: 8rpx 12rpx;
}

.sheet-section {
  margin-top: 22rpx;
}
.sec-label {
  font-size: 25rpx;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 12rpx;
}
.mt-sec {
  margin-top: 16rpx;
}

.verify-row {
  display: flex;
  gap: 12rpx;
  align-items: center;
}

.verify-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 14rpx 20rpx;
  border-radius: 12rpx;
  background: #eff6ff;
  color: #1e40af;
  font-size: 24rpx;
  font-weight: 600;
  flex: none;
}

.verify-input {
  flex: 1;
  height: 72rpx;
  border: 2rpx solid #cbd5e1;
  border-radius: 12rpx;
  padding: 0 18rpx;
  font-size: 25rpx;
  background: #f8fafc;
}

.gps-text {
  font-size: 23rpx;
  color: #64748b;
}

.item-card {
  border: 2rpx solid #e2e8f0;
  border-radius: 14rpx;
  padding: 16rpx;
  margin-bottom: 14rpx;
}

.item-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10rpx;
}
.item-name {
  font-size: 26rpx;
  font-weight: 500;
  color: #0f172a;
}
.item-badge {
  font-size: 20rpx;
  color: #b91c1c;
  background: #fee2e2;
  padding: 2rpx 10rpx;
  border-radius: 6rpx;
}
.item-body {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}
.num-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.range-hint {
  font-size: 22rpx;
  color: #64748b;
  flex: none;
}
.warn-line {
  font-size: 22rpx;
  color: #b91c1c;
}

.desc-area {
  width: 100%;
  height: 130rpx;
  border: 2rpx solid #cbd5e1;
  border-radius: 12rpx;
  padding: 14rpx 18rpx;
  box-sizing: border-box;
  font-size: 25rpx;
  margin-top: 10rpx;
  margin-bottom: 14rpx;
}

.photo-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}
.photo-thumb {
  position: relative;
  width: 128rpx;
  height: 128rpx;
  border-radius: 12rpx;
  overflow: hidden;
  border: 2rpx solid #e2e8f0;
}
.thumb-img {
  width: 100%;
  height: 100%;
}
.thumb-del {
  position: absolute;
  top: 4rpx;
  right: 4rpx;
  width: 36rpx;
  height: 36rpx;
  line-height: 34rpx;
  text-align: center;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.65);
  color: #ffffff;
  font-size: 24rpx;
}
.photo-add {
  width: 128rpx;
  height: 128rpx;
  border: 2rpx dashed #93c5fd;
  background: #eff6ff;
  border-radius: 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #1e40af;
  font-size: 22rpx;
  gap: 6rpx;
}

.sheet-footer {
  margin-top: 28rpx;
  padding-bottom: 24rpx;
}
.dialog-btns {
  display: flex;
  gap: 16rpx;
  margin-top: 16rpx;
}
</style>

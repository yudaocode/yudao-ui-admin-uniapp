<script lang="ts" setup>
import type { MaterialInput, WorkOrderDetail, WorkOrderView } from '@/api/property/workOrder'
import dayjs from 'dayjs'
import { computed, reactive, ref } from 'vue'
import { uploadFile } from '@/api/infra/file'
import { propertyCommandKey } from '@/api/property/common'
import {
  acceptWorkOrder,
  actOnWorkOrder,
  getWorkOrderDetail,
  getWorkOrders,
  WORK_ORDER_ACTION_NAMES,
  WORK_ORDER_STATUS_NAMES,
  WORK_ORDER_TYPE_NAMES,
} from '@/api/property/workOrder'
import { toLoginPage } from '@/utils/toLoginPage'
import { usePropertyContext } from '../composables/usePropertyContext'

defineOptions({ name: 'PropertyStaffHandle' })

definePage({
  excludeLoginPath: true,
  style: {
    navigationBarTitleText: '处理回填',
    navigationBarBackgroundColor: '#FFFFFF',
    navigationBarTextStyle: 'black',
    backgroundColor: '#F5F7FA',
  },
})

const {
  tokenStore,
  ctxLoading,
  ctxError,
  projects,
  projectId,
  activeProject,
  loadContext,
  pickProject,
} = usePropertyContext()

const requestedOrderId = ref('')
const candidateOrders = ref<WorkOrderView[]>([])
const detail = ref<WorkOrderDetail | null>(null)
const loading = ref(false)
const pageError = ref('')
const submitting = ref(false)
const uploadingPhoto = ref(false)
const choosingPhoto = ref(false)

const form = reactive({
  remark: '',
  laborMinutes: '',
  laborCost: '',
  photos: [] as string[],
  materials: [] as MaterialInput[],
  commandKey: '',
})

const materialDraft = reactive({
  open: false,
  name: '',
  quantity: '1',
  unit: '个',
  unitPrice: '',
})

const acceptModal = reactive({
  open: false,
  result: 'PASS' as 'PASS' | 'REJECT',
  comment: '',
})

const reasonModal = reactive({
  open: false,
  action: '' as 'PAUSE' | 'REFUSE' | 'TRANSFER' | '',
  assigneeId: '',
  reason: '',
})

const wo = computed(() => detail.value?.workOrder ?? null)
const allowed = computed(() => detail.value?.allowedActions ?? [])
const canSubmit = computed(() => allowed.value.includes('SUBMIT'))
const canStart = computed(() => allowed.value.includes('START'))
const canAck = computed(() => allowed.value.includes('ACK'))
const canResume = computed(() => allowed.value.includes('RESUME'))
const canPause = computed(() => allowed.value.includes('PAUSE'))
const canTransfer = computed(() => allowed.value.includes('TRANSFER'))
const canAccept = computed(() => allowed.value.includes('ACCEPT'))

const materialCostTotal = computed(() =>
  form.materials.reduce((sum, m) => sum + (Number(m.quantity || 0) * Number(m.unitPrice || 0)), 0),
)

function draftStorageKey(id: string) {
  return `property:wo-handle-draft:${id}`
}

function saveLocalDraft() {
  if (!wo.value)
    return
  try {
    uni.setStorageSync(draftStorageKey(wo.value.id), {
      remark: form.remark,
      laborMinutes: form.laborMinutes,
      laborCost: form.laborCost,
      photos: form.photos,
      materials: form.materials,
    })
    uni.showToast({ title: '已暂存到本地', icon: 'success' })
  } catch {
    uni.showToast({ title: '暂存失败', icon: 'none' })
  }
}

function restoreFormFromDetail(d: WorkOrderDetail) {
  const w = d.workOrder
  let draft: any = null
  try {
    draft = uni.getStorageSync(draftStorageKey(w.id))
  } catch { /* ignore */ }

  if (draft && canSubmit.value) {
    form.remark = draft.remark ?? w.resultNote ?? ''
    form.laborMinutes = draft.laborMinutes ?? (w.laborMinutes != null ? String(w.laborMinutes) : '')
    form.laborCost = draft.laborCost ?? (w.laborCost != null ? String(w.laborCost) : '')
    form.photos = Array.isArray(draft.photos) ? draft.photos : [...(w.photos ?? [])]
    form.materials = Array.isArray(draft.materials)
      ? draft.materials
      : (w.materials ?? []).map(m => ({
          name: m.name,
          quantity: Number(m.quantity || 1),
          unit: m.unit || '个',
          unitPrice: m.unitPrice != null ? Number(m.unitPrice) : 0,
        }))
  } else {
    form.remark = w.resultNote ?? ''
    form.laborMinutes = w.laborMinutes != null ? String(w.laborMinutes) : ''
    form.laborCost = w.laborCost != null ? String(w.laborCost) : ''
    form.photos = [...(w.photos ?? [])]
    form.materials = (w.materials ?? []).map(m => ({
      name: m.name,
      quantity: Number(m.quantity || 1),
      unit: m.unit || '个',
      unitPrice: m.unitPrice != null ? Number(m.unitPrice) : 0,
    }))
  }
  form.commandKey = propertyCommandKey()
}

async function loadDetail(orderId: string) {
  if (!projectId.value || !orderId)
    return
  loading.value = true
  pageError.value = ''
  try {
    const res = await getWorkOrderDetail(projectId.value, orderId)
    detail.value = res
    restoreFormFromDetail(res)
  } catch (err: any) {
    pageError.value = err?.msg || err?.message || '加载工单详情失败'
    detail.value = null
  } finally {
    loading.value = false
  }
}

async function initAndLoad() {
  const ctx = await loadContext()
  if (!ctx || !projectId.value)
    return

  if (requestedOrderId.value) {
    await loadDetail(requestedOrderId.value)
    return
  }

  // 未携带 id 时，自动拉取当前员工待处理工单
  loading.value = true
  pageError.value = ''
  try {
    const page = await getWorkOrders(projectId.value, {
      pageNo: 1,
      pageSize: 20,
      view: 'MINE',
    })
    candidateOrders.value = (page.list || []).filter(o => !['COMPLETED', 'CANCELLED'].includes(o.status))
    const preferred = candidateOrders.value.find(o => o.status === 'IN_PROGRESS') ?? candidateOrders.value[0]
    if (preferred) {
      await loadDetail(preferred.id)
    } else {
      detail.value = null
    }
  } catch (err: any) {
    pageError.value = err?.msg || err?.message || '加载我的工单失败'
    detail.value = null
  } finally {
    loading.value = false
  }
}

onLoad((options: Record<string, string> | undefined) => {
  if (options?.id)
    requestedOrderId.value = options.id
})

onShow(() => {
  if (choosingPhoto.value)
    return
  if (detail.value && canSubmit.value && (!requestedOrderId.value || detail.value.workOrder.id === requestedOrderId.value))
    return
  void initAndLoad()
})

function onPickProject() {
  pickProject(() => {
    requestedOrderId.value = ''
    void initAndLoad()
  })
}

function onSwitchCandidate() {
  if (candidateOrders.value.length <= 1)
    return
  uni.showActionSheet({
    itemList: candidateOrders.value.map(o => `${o.workOrderNo} · ${o.title}`),
    success: (res) => {
      const picked = candidateOrders.value[res.tapIndex]
      if (picked) {
        requestedOrderId.value = picked.id
        void loadDetail(picked.id)
      }
    },
  })
}

function chooseAndUploadPhotos() {
  if (uploadingPhoto.value || !canSubmit.value)
    return
  choosingPhoto.value = true
  uni.chooseImage({
    count: Math.max(1, 9 - form.photos.length),
    sizeType: ['compressed'],
    sourceType: ['camera', 'album'],
    success: async (res) => {
      uploadingPhoto.value = true
      try {
        for (const path of res.tempFilePaths) {
          const url = await uploadFile(path, 'work-order')
          form.photos.push(url)
        }
        uni.showToast({ title: '照片上传成功', icon: 'success' })
      } catch (err: any) {
        uni.showToast({ title: err?.message || '上传失败', icon: 'none' })
      } finally {
        uploadingPhoto.value = false
      }
    },
    complete: () => {
      choosingPhoto.value = false
    },
  })
}

function removePhoto(idx: number) {
  if (!canSubmit.value)
    return
  form.photos.splice(idx, 1)
}

function openAddMaterial() {
  materialDraft.name = ''
  materialDraft.quantity = '1'
  materialDraft.unit = '个'
  materialDraft.unitPrice = ''
  materialDraft.open = true
}

function confirmAddMaterial() {
  const qty = Number(materialDraft.quantity)
  const price = materialDraft.unitPrice.trim() ? Number(materialDraft.unitPrice) : 0
  if (!materialDraft.name.trim()) {
    uni.showToast({ title: '请输入耗材名称', icon: 'none' })
    return
  }
  if (Number.isNaN(qty) || qty <= 0) {
    uni.showToast({ title: '请输入有效数量', icon: 'none' })
    return
  }
  if (Number.isNaN(price) || price < 0) {
    uni.showToast({ title: '请输入有效单价', icon: 'none' })
    return
  }
  form.materials.push({
    name: materialDraft.name.trim(),
    quantity: qty,
    unit: materialDraft.unit.trim() || undefined,
    unitPrice: price,
  })
  materialDraft.open = false
}

function removeMaterial(idx: number) {
  if (!canSubmit.value)
    return
  form.materials.splice(idx, 1)
}

async function runAction(action: 'ACK' | 'RESUME' | 'START') {
  if (!wo.value || submitting.value)
    return
  submitting.value = true
  try {
    await actOnWorkOrder(
      projectId.value,
      wo.value.id,
      { expectedVersion: wo.value.version, action },
      propertyCommandKey(),
    )
    uni.showToast({ title: `${WORK_ORDER_ACTION_NAMES[action] || action}成功`, icon: 'success' })
    await loadDetail(wo.value.id)
  } catch {
    /* 拦截器已提示 */
  } finally {
    submitting.value = false
  }
}

function openReasonModal(action: 'PAUSE' | 'REFUSE' | 'TRANSFER') {
  reasonModal.action = action
  reasonModal.reason = ''
  reasonModal.assigneeId = detail.value?.assigneeCandidates?.[0]?.id ?? ''
  reasonModal.open = true
}

async function submitReasonModal() {
  if (!wo.value || !reasonModal.action || submitting.value)
    return
  if (reasonModal.action === 'TRANSFER' && !reasonModal.assigneeId) {
    uni.showToast({ title: '请选择接收人员', icon: 'none' })
    return
  }
  if ((reasonModal.action === 'PAUSE' || reasonModal.action === 'REFUSE') && !reasonModal.reason.trim()) {
    uni.showToast({ title: '请填写原因说明', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    await actOnWorkOrder(
      projectId.value,
      wo.value.id,
      {
        expectedVersion: wo.value.version,
        action: reasonModal.action,
        assigneeId: reasonModal.assigneeId || undefined,
        reason: reasonModal.reason.trim() || undefined,
      },
      propertyCommandKey(),
    )
    reasonModal.open = false
    uni.showToast({ title: '操作成功', icon: 'success' })
    await loadDetail(wo.value.id)
  } catch {
    /* 拦截器已提示 */
  } finally {
    submitting.value = false
  }
}

async function submitResult() {
  if (!wo.value || !canSubmit.value || submitting.value)
    return
  if (!form.remark.trim()) {
    uni.showToast({ title: '请填写处理说明', icon: 'none' })
    return
  }
  const minutes = form.laborMinutes.trim() ? Number(form.laborMinutes) : undefined
  const laborCost = form.laborCost.trim() ? Number(form.laborCost) : undefined
  if (minutes !== undefined && (Number.isNaN(minutes) || minutes < 0)) {
    uni.showToast({ title: '工时格式不正确', icon: 'none' })
    return
  }
  if (laborCost !== undefined && (Number.isNaN(laborCost) || laborCost < 0)) {
    uni.showToast({ title: '人工费格式不正确', icon: 'none' })
    return
  }

  submitting.value = true
  try {
    await actOnWorkOrder(
      projectId.value,
      wo.value.id,
      {
        expectedVersion: wo.value.version,
        action: 'SUBMIT',
        remark: form.remark.trim(),
        laborMinutes: minutes,
        laborCost,
        materialCost: form.materials.length > 0 ? Number(materialCostTotal.value.toFixed(2)) : undefined,
        materials: form.materials,
        photos: form.photos,
      },
      form.commandKey,
    )
    try {
      uni.removeStorageSync(draftStorageKey(wo.value.id))
    } catch { /* ignore */ }
    uni.showToast({ title: '已提交验收', icon: 'success' })
    await loadDetail(wo.value.id)
  } catch {
    /* 拦截器已提示 */
  } finally {
    submitting.value = false
  }
}

async function submitAcceptance() {
  if (!wo.value || submitting.value)
    return
  if (!acceptModal.comment.trim()) {
    uni.showToast({ title: '请填写验收意见', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    await acceptWorkOrder(
      projectId.value,
      wo.value.id,
      {
        expectedVersion: wo.value.version,
        result: acceptModal.result,
        comment: acceptModal.comment.trim(),
      },
      propertyCommandKey(),
    )
    acceptModal.open = false
    uni.showToast({ title: acceptModal.result === 'PASS' ? '已验收通过' : '已退回处理', icon: 'success' })
    await loadDetail(wo.value.id)
  } catch {
    /* 拦截器已提示 */
  } finally {
    submitting.value = false
  }
}

function formatTime(val?: null | string) {
  return val ? dayjs(val).format('MM-DD HH:mm') : '—'
}

function goOrders() {
  uni.redirectTo({ url: '/pages-property/orders/index' })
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
        <text>正在加载项目上下文...</text>
      </view>

      <template v-else>
        <view class="prop-topbar">
          <view class="project-chip" @click="onPickProject">
            <text class="project-chip-text">{{ activeProject?.name || '选择项目' }}</text>
            <view v-if="projects.length > 1" class="i-lucide-chevron-down ic-25" />
          </view>
          <view v-if="candidateOrders.length > 1" class="text-action" @click="onSwitchCandidate">
            <text>切换工单 ({{ candidateOrders.length }})</text>
            <view class="i-lucide-chevron-down ic-25" />
          </view>
        </view>

        <view v-if="pageError" class="prop-state-card">
          <view class="state-title">
            {{ pageError }}
          </view>
          <view class="prop-btn primary state-btn" @click="initAndLoad()">
            重新加载
          </view>
        </view>

        <view v-else-if="loading && !wo" class="prop-state-card">
          <text>正在加载工单详情...</text>
        </view>

        <view v-else-if="!wo" class="prop-state-card">
          <view class="state-title">
            当前暂无待回填工单
          </view>
          <view class="state-desc">
            您可以前往我的工单列表查看或接单
          </view>
          <view class="prop-btn primary state-btn" @click="goOrders">
            查看我的工单
          </view>
        </view>

        <template v-else>
          <!-- 工单摘要 -->
          <view class="prop-card summary-card">
            <view class="prop-row prop-between">
              <view class="eyebrow">
                {{ wo.workOrderNo }} · {{ WORK_ORDER_TYPE_NAMES[wo.type] || wo.type }}
              </view>
              <view class="pill" :class="wo.overdue ? 'red' : wo.status === 'COMPLETED' ? 'teal' : 'cobalt'">
                {{ WORK_ORDER_STATUS_NAMES[wo.status] || wo.status }}
              </view>
            </view>

            <view class="job-title">
              {{ wo.title }}
            </view>

            <view v-if="wo.description" class="job-desc">
              {{ wo.description }}
            </view>

            <view class="job-meta">
              <view class="meta-line">
                <view class="i-lucide-map-pin ic-25" />
                <text>{{ [wo.houseCode, wo.pointName].filter(Boolean).join(' · ') || '公共区域' }}</text>
                <text v-if="wo.assigneeName" class="sep">·</text>
                <text v-if="wo.assigneeName">执行人：{{ wo.assigneeName }}</text>
              </view>
              <view class="meta-line">
                <view class="i-lucide-clock-3 ic-25" />
                <text :class="{ 'red-text': wo.overdue }">
                  时限 {{ formatTime(wo.dueAt) }}{{ wo.overdue ? ' (已超时)' : '' }}
                </text>
              </view>
            </view>

            <view v-if="detail?.serviceRequest" class="requester-box">
              <text class="requester-label">关联诉求 {{ detail.serviceRequest.requestNo }}</text>
              <text class="requester-name">报事人：{{ detail.serviceRequest.requesterName || '住户' }}</text>
            </view>
          </view>

          <!-- 状态流转提示操作（尚未处于 IN_PROGRESS 时） -->
          <view v-if="canAck || canStart || canResume || canPause || canTransfer" class="prop-card ops-card">
            <view class="sec-title">
              工单执行操作
            </view>
            <view class="ops-row">
              <view v-if="canAck" class="prop-btn primary ops-btn" @click="runAction('ACK')">
                接单确认
              </view>
              <view v-if="canStart" class="prop-btn primary ops-btn" @click="runAction('START')">
                开始处理
              </view>
              <view v-if="canResume" class="prop-btn primary ops-btn" @click="runAction('RESUME')">
                恢复处理
              </view>
              <view v-if="canPause" class="prop-btn secondary ops-btn" @click="openReasonModal('PAUSE')">
                暂停
              </view>
              <view v-if="canTransfer" class="prop-btn secondary ops-btn" @click="openReasonModal('TRANSFER')">
                转派
              </view>
            </view>
          </view>

          <!-- 处理回填表单（进行中可编辑，其他状态只读展示已回填数据） -->
          <view class="prop-card form-card">
            <view class="sec-title">
              {{ canSubmit ? '现场处理回填' : '处理回填记录' }}
            </view>

            <view class="prop-field">
              <view class="label">
                处理说明 <text v-if="canSubmit" class="required">*</text>
              </view>
              <textarea
                v-model="form.remark"
                :disabled="!canSubmit"
                class="field-textarea"
                placeholder="请描述故障排查与处理结果"
              />
            </view>

            <view class="grid-inputs">
              <view class="prop-field flex-1">
                <view class="label">
                  工时（分钟）
                </view>
                <input
                  v-model="form.laborMinutes"
                  :disabled="!canSubmit"
                  type="number"
                  class="field-input"
                  placeholder="选填"
                >
              </view>
              <view class="prop-field flex-1">
                <view class="label">
                  人工费（元）
                </view>
                <input
                  v-model="form.laborCost"
                  :disabled="!canSubmit"
                  type="digit"
                  class="field-input"
                  placeholder="选填"
                >
              </view>
            </view>

            <!-- 现场照片 -->
            <view class="prop-field">
              <view class="prop-row prop-between">
                <view class="label">
                  现场照片
                </view>
                <view class="muted">
                  {{ form.photos.length }} / 9
                </view>
              </view>
              <view class="photo-grid">
                <view v-for="(url, idx) in form.photos" :key="url" class="photo-thumb">
                  <image :src="url" mode="aspectFill" class="thumb-img" />
                  <view v-if="canSubmit" class="thumb-del" @click="removePhoto(idx)">
                    ×
                  </view>
                </view>
                <view v-if="canSubmit && form.photos.length < 9" class="photo-add" @click="chooseAndUploadPhotos">
                  <view class="i-lucide-camera ic-35" />
                  <text>{{ uploadingPhoto ? '上传中' : '拍照上传' }}</text>
                </view>
                <view v-if="!canSubmit && form.photos.length === 0" class="muted">
                  暂无现场照片
                </view>
              </view>
            </view>

            <!-- 耗材明细 -->
            <view class="materials-block">
              <view class="prop-row prop-between">
                <view class="label-text">
                  耗材记录（合计 ¥{{ materialCostTotal.toFixed(2) }}）
                </view>
                <view v-if="canSubmit" class="text-action" @click="openAddMaterial">
                  + 添加耗材
                </view>
              </view>
              <view v-if="form.materials.length === 0" class="muted empty-mat">
                暂无耗材记录
              </view>
              <view v-for="(m, idx) in form.materials" :key="idx" class="mat-row">
                <view class="mat-info">
                  <text class="mat-name">{{ m.name }}</text>
                  <text class="mat-sub">× {{ m.quantity }}{{ m.unit || '' }} · ¥{{ Number(m.unitPrice || 0).toFixed(2) }}</text>
                </view>
                <view v-if="canSubmit" class="mat-del" @click="removeMaterial(idx)">
                  删除
                </view>
              </view>
            </view>
          </view>

          <!-- 动作历史 -->
          <view v-if="detail?.actions?.length" class="prop-card">
            <view class="sec-title">
              流转记录
            </view>
            <view v-for="act in detail.actions" :key="act.actionSeq" class="timeline-row">
              <view class="timeline-head">
                <text class="timeline-act">{{ WORK_ORDER_ACTION_NAMES[act.action] || act.action }}</text>
                <text class="muted">{{ formatTime(act.occurredAt) }}</text>
              </view>
              <view v-if="act.operatorName || act.reason || act.remark" class="timeline-body">
                {{ [act.operatorName, act.reason, act.remark].filter(Boolean).join(' · ') }}
              </view>
            </view>
          </view>
        </template>
      </template>
    </view>

    <!-- 底部提交栏 -->
    <view v-if="wo && (canSubmit || canAccept)" class="prop-footer">
      <view v-if="canSubmit" class="dual-buttons">
        <view class="prop-btn secondary" @click="saveLocalDraft">
          <text>暂存草稿</text>
        </view>
        <view class="prop-btn primary" @click="submitResult">
          <text>{{ submitting ? '提交中...' : '提交验收' }}</text>
        </view>
      </view>
      <view v-else-if="canAccept" class="prop-btn primary" @click="acceptModal.open = true">
        <text>进行工单验收</text>
      </view>
    </view>

    <!-- 添加耗材弹窗 -->
    <view v-if="materialDraft.open" class="prop-sheet-mask" @click.self="materialDraft.open = false">
      <view class="prop-dialog-card">
        <view class="sec-title">
          添加耗材记录
        </view>
        <view class="dialog-form">
          <view class="prop-field">
            <view class="label">
              耗材名称 <text class="required">*</text>
            </view>
            <input v-model="materialDraft.name" class="field-input" placeholder="例如：角阀 / LED灯管">
          </view>
          <view class="grid-inputs">
            <view class="prop-field flex-1">
              <view class="label">
                数量
              </view>
              <input v-model="materialDraft.quantity" type="digit" class="field-input">
            </view>
            <view class="prop-field flex-1">
              <view class="label">
                单位
              </view>
              <input v-model="materialDraft.unit" class="field-input">
            </view>
          </view>
          <view class="prop-field">
            <view class="label">
              单价（元）
            </view>
            <input v-model="materialDraft.unitPrice" type="digit" class="field-input" placeholder="0.00">
          </view>
        </view>
        <view class="dialog-btns">
          <view class="prop-btn secondary flex-1" @click="materialDraft.open = false">
            取消
          </view>
          <view class="prop-btn primary flex-1" @click="confirmAddMaterial">
            确认添加
          </view>
        </view>
      </view>
    </view>

    <!-- 原因 / 转派弹窗 -->
    <view v-if="reasonModal.open" class="prop-sheet-mask" @click.self="reasonModal.open = false">
      <view class="prop-dialog-card">
        <view class="sec-title">
          {{ reasonModal.action === 'TRANSFER' ? '转派工单' : reasonModal.action === 'PAUSE' ? '暂停处理' : '退回工单' }}
        </view>
        <view v-if="reasonModal.action === 'TRANSFER'" class="dialog-form">
          <view class="chip-row">
            <view
              v-for="cand in detail?.assigneeCandidates || []"
              :key="cand.id"
              class="chip"
              :class="{ selected: reasonModal.assigneeId === cand.id }"
              @click="reasonModal.assigneeId = cand.id"
            >
              {{ cand.name }}
            </view>
          </view>
        </view>
        <view class="prop-field dialog-form">
          <view class="label">
            说明
          </view>
          <textarea v-model="reasonModal.reason" class="field-textarea" placeholder="请填写原因说明" />
        </view>
        <view class="dialog-btns">
          <view class="prop-btn secondary flex-1" @click="reasonModal.open = false">
            取消
          </view>
          <view class="prop-btn primary flex-1" @click="submitReasonModal">
            确认
          </view>
        </view>
      </view>
    </view>

    <!-- 验收弹窗 -->
    <view v-if="acceptModal.open" class="prop-sheet-mask" @click.self="acceptModal.open = false">
      <view class="prop-dialog-card">
        <view class="sec-title">
          工单验收
        </view>
        <view class="chip-row dialog-form">
          <view class="chip" :class="{ selected: acceptModal.result === 'PASS' }" @click="acceptModal.result = 'PASS'">
            验收通过
          </view>
          <view class="chip bad" :class="{ selected: acceptModal.result === 'REJECT' }" @click="acceptModal.result = 'REJECT'">
            驳回重修
          </view>
        </view>
        <view class="prop-field dialog-form">
          <view class="label">
            验收意见 <text class="required">*</text>
          </view>
          <textarea v-model="acceptModal.comment" class="field-textarea" placeholder="请输入验收说明" />
        </view>
        <view class="dialog-btns">
          <view class="prop-btn secondary flex-1" @click="acceptModal.open = false">
            取消
          </view>
          <view class="prop-btn primary flex-1" @click="submitAcceptance">
            提交验收
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
@import '../styles/property-theme.scss';

.content {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  padding: 24rpx 28rpx 32rpx;
  padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
}

.job-title {
  font-size: 34rpx;
  line-height: 48rpx;
  font-weight: 700;
  color: #0f172a;
  margin-top: 10rpx;
}

.job-desc {
  font-size: 25rpx;
  color: #475569;
  line-height: 36rpx;
  margin-top: 8rpx;
}

.job-meta {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  margin-top: 14rpx;
}

.meta-line {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 23rpx;
  color: #64748b;
}

.requester-box {
  margin-top: 16rpx;
  padding: 14rpx 18rpx;
  background: #f8fafc;
  border: 2rpx solid #e2e8f0;
  border-radius: 14rpx;
  display: flex;
  justify-content: space-between;
  font-size: 23rpx;
  color: #334155;
}

.requester-label {
  color: #64748b;
}
.requester-name {
  font-weight: 500;
}

.sec-title {
  font-size: 29rpx;
  font-weight: 600;
  color: #0f172a;
}

.ops-card {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.ops-row {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.ops-btn {
  flex: 1;
  min-width: 180rpx;
  height: 78rpx;
  font-size: 25rpx;
}

.form-card {
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.grid-inputs {
  display: flex;
  gap: 16rpx;
}

.flex-1 {
  flex: 1;
}

.photo-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}

.photo-thumb {
  position: relative;
  width: 144rpx;
  height: 144rpx;
  border-radius: 14rpx;
  overflow: hidden;
  border: 2rpx solid #e2e8f0;
}

.thumb-img {
  width: 100%;
  height: 100%;
}

.thumb-del {
  position: absolute;
  right: 0;
  top: 0;
  width: 40rpx;
  height: 40rpx;
  background: rgba(15, 23, 42, 0.65);
  color: #ffffff;
  text-align: center;
  line-height: 38rpx;
  font-size: 26rpx;
}

.photo-add {
  width: 144rpx;
  height: 144rpx;
  border-radius: 14rpx;
  border: 2rpx dashed #93c5fd;
  background: #eff6ff;
  color: #1e40af;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  font-size: 22rpx;
}

.materials-block {
  border-top: 2rpx solid #f1f5f9;
  padding-top: 18rpx;
}

.label-text {
  font-size: 26rpx;
  font-weight: 600;
  color: #0f172a;
}

.empty-mat {
  font-size: 23rpx;
  margin-top: 10rpx;
}

.mat-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f1f5f9;
  &:last-child {
    border-bottom: 0;
  }
}

.mat-info {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.mat-name {
  font-size: 25rpx;
  font-weight: 500;
  color: #0f172a;
}

.mat-sub {
  font-size: 22rpx;
  color: #64748b;
}

.mat-del {
  font-size: 23rpx;
  color: #b91c1c;
  padding: 8rpx 12rpx;
}

.timeline-row {
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f1f5f9;
  &:last-child {
    border-bottom: 0;
  }
}

.timeline-head {
  display: flex;
  justify-content: space-between;
  font-size: 24rpx;
}

.timeline-act {
  font-weight: 600;
  color: #1e40af;
}

.timeline-body {
  font-size: 23rpx;
  color: #475569;
  margin-top: 6rpx;
}

.dialog-form {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-top: 16rpx;
}

.dialog-btns {
  display: flex;
  gap: 16rpx;
  margin-top: 24rpx;
}
</style>

<!-- 工作流运行详情页 -->
<script lang="ts" setup>
import type { WorkflowRunNodeRow } from './modules/run-node'
import type { AiWorkflowRunRespVO } from '@/api/ai1/workflow/run'
import type { WorkflowGraph } from '@/pages-ai1/workflow/utils'

import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { getWorkflowRun, getWorkflowRunGraph, stopWorkflowRun } from '@/api/ai1/workflow/run'
import { useAccess } from '@/hooks/useAccess'
import { getWorkflowRunTypeLabel, parseWorkflowGraph } from '@/pages-ai1/workflow/utils'
import { navigateBackPlus } from '@/utils'
import {
  AiWorkflowNodeRunStatusEnum,
  DICT_TYPE,
  isAiWorkflowRunning,
  isAiWorkflowWaiting,
} from '@/utils/constants'
import { formatDateTime, formatMsDuration } from '@/utils/date'
import { formatJson } from '@/utils/format'
import { parseId } from '@/utils/id'

import GraphEditor from '../../components/graph-editor.vue'
import RunConfirmCard from './modules/run-confirm-card.vue'
import { buildRunNodeRows } from './modules/run-node'
import RunNodeList from './modules/run-node-list.vue'
import RunNodePopup from './modules/run-node-popup.vue'

const props = defineProps<{
  id?: string // 运行编号
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const POLL_INTERVAL = 1000 // 运行中的轮询间隔（毫秒）
const WAITING_POLL_INTERVAL = 5000 // 等待确认的轮询间隔（毫秒）：发现其它人已确认、已停止或已超时
const RETRY_POLL_INTERVAL = 5000 // 加载失败后的重试间隔（毫秒）
const MAX_RETRY_COUNT = 3 // 连续失败的最大重试次数：超过后停止自动刷新，可手动刷新
const VIEW_OPTIONS = ['节点执行', '编排快照'] // 回放视图：结构化节点执行、只读编排

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<AiWorkflowRunRespVO>() // 当前运行，含节点摘要
const graphText = ref('') // 本次运行使用的图 JSON
const graph = ref<WorkflowGraph>() // 解析后的图；解析失败时为空
const loading = ref(false)
const stopping = ref(false)
const viewMode = ref(VIEW_OPTIONS[0])
const nodeVisible = ref(false)
const selectedRow = ref<WorkflowRunNodeRow>() // 查看输入输出的节点行
let pollTimer: ReturnType<typeof setTimeout> | undefined // 轮询定时器；运行结束、页面隐藏或卸载时清除
let unloaded = false // 已卸载：不再发起请求、不再回写
let hidden = false // 页面已隐藏：暂停轮询，回到页面时恢复
let failCount = 0 // 连续加载失败的次数

const running = computed(() => isAiWorkflowRunning(detailData.value?.status))
const waiting = computed(() => isAiWorkflowWaiting(detailData.value?.status))
const active = computed(() => running.value || waiting.value) // 未结束：可停止，未执行节点显示未开始
const nodeRows = computed(() => buildRunNodeRows(graph.value, detailData.value?.nodes))
const waitingRow = computed(() => nodeRows.value.find(row => row.status === AiWorkflowNodeRunStatusEnum.WAITING)) // 等待确认的行：同一时间只有一个

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/workflow/run/index')
}

/** 停止轮询 */
function clearPoll() {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = undefined
  }
}

/** 安排下一次刷新；页面隐藏或卸载时不安排 */
function schedule(delay: number) {
  clearPoll()
  if (!unloaded && !hidden) {
    pollTimer = setTimeout(refresh, delay)
  }
}

/** 加载本次运行使用的图：节点名称、类型、循环层级从图中对照 */
async function loadGraph(id: number) {
  const data = await getWorkflowRunGraph(id)
  if (unloaded) {
    return
  }
  graphText.value = data || ''
  graph.value = parseWorkflowGraph(data).graph
}

/** 加载运行详情；未结束时继续轮询，加载失败时有限次重试 */
async function refresh() {
  clearPoll()
  const id = parseId(props.id)
  if (!id || unloaded) {
    return
  }
  loading.value = true
  try {
    const data = await getWorkflowRun(id)
    if (unloaded) {
      return
    }
    failCount = 0
    detailData.value = data
    // 节点弹层打开时同步最新的运行摘要，弹层按状态变化刷新输入输出
    if (selectedRow.value) {
      selectedRow.value = nodeRows.value.find(row => row.rowKey === selectedRow.value?.rowKey) || selectedRow.value
    }
    if (isAiWorkflowRunning(data.status)) {
      schedule(POLL_INTERVAL)
    } else if (isAiWorkflowWaiting(data.status)) {
      schedule(WAITING_POLL_INTERVAL)
    }
  } catch {
    // 还没加载到、或仍未结束时重试，连续失败超过上限后停止，避免一直提示
    if (unloaded || (detailData.value && !active.value)) {
      return
    }
    failCount++
    if (failCount <= MAX_RETRY_COUNT) {
      schedule(RETRY_POLL_INTERVAL)
    } else {
      toast.warning('运行状态多次加载失败，已停止自动刷新，可点击刷新重试')
    }
  } finally {
    loading.value = false
  }
}

/** 手动刷新：重置失败次数后重新加载，图未加载成功时一并重试 */
function handleRefresh() {
  failCount = 0
  const id = parseId(props.id)
  if (id && !graphText.value) {
    loadGraph(id)
  }
  refresh()
}

/** 查看节点输入输出 */
function handleSelectNode(row: WorkflowRunNodeRow) {
  selectedRow.value = row
  nodeVisible.value = true
}

/** 停止运行：运行中、等待确认的运行都可以停止，停止后刷新一次状态 */
async function handleStop() {
  const run = detailData.value
  if (!run || !active.value) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确认停止本次运行吗？已发出的模型请求不会撤回。' })
  } catch {
    return
  }
  stopping.value = true
  try {
    await stopWorkflowRun(run.id)
    toast.success('已停止')
    uni.$emit('ai1:workflow:run:reload')
  } catch {
  } finally {
    stopping.value = false
    // 停止成功、失败（例如说已被其它人处理）都刷新一次
    handleRefresh()
  }
}

/** 人工确认提交成功：运行继续，刷新状态 */
function handleConfirmed() {
  uni.$emit('ai1:workflow:run:reload')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  loadGraph(id)
  refresh()
})

/** 回到页面：未结束的运行恢复轮询 */
onShow(() => {
  if (!hidden) {
    return
  }
  hidden = false
  if (active.value) {
    refresh()
  }
})

/** 离开页面：暂停轮询 */
onHide(() => {
  hidden = true
  clearPoll()
})

/** 卸载 */
onUnload(() => {
  unloaded = true
  clearPoll()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="detailData ? `运行 #${detailData.id}` : '运行详情'"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <view v-if="!detailData" class="py-96rpx text-center text-26rpx text-[#999]">
      {{ loading ? '加载中...' : '暂无运行记录' }}
    </view>

    <!-- 详情 -->
    <view v-else class="p-24rpx pb-160rpx">
      <view class="overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <wd-cell title="工作流" :value="detailData.workflowName || `#${detailData.workflowId}`" />
          <wd-cell title="运行类型" :value="getWorkflowRunTypeLabel(detailData.version)" />
          <wd-cell title="状态">
            <dict-tag :type="DICT_TYPE.AI_WORKFLOW_RUN_STATUS" :value="detailData.status" />
          </wd-cell>
          <wd-cell title="开始时间" :value="formatDateTime(detailData.startTime)" />
          <wd-cell title="结束时间" :value="formatDateTime(detailData.endTime)" />
          <wd-cell title="耗时" :value="formatMsDuration(detailData.duration)" />
        </wd-cell-group>
      </view>
      <view v-if="detailData.errorMessage" class="mt-24rpx whitespace-pre-wrap break-all rounded-12rpx bg-[#fff1f0] p-20rpx text-24rpx text-[#f5222d]">
        {{ detailData.errorMessage }}
      </view>

      <!-- 人工确认 -->
      <view v-if="waiting && waitingRow" class="mt-24rpx">
        <RunConfirmCard
          :key="`${detailData.id}#${waitingRow.rowKey}`"
          :run-id="detailData.id"
          :node-key="waitingRow.nodeKey"
          :iteration-index="waitingRow.iterationIndex"
          :label="waitingRow.label"
          @submitted="handleConfirmed"
          @stop="handleStop"
        />
      </view>

      <!-- 输入输出 -->
      <view class="mb-12rpx mt-24rpx text-28rpx text-[#333] font-semibold">
        调用参数
      </view>
      <view class="whitespace-pre-wrap break-all rounded-12rpx bg-white p-20rpx text-24rpx text-[#666] font-mono">
        {{ formatJson(detailData.inputs, '') }}
      </view>
      <view class="mb-12rpx mt-24rpx text-28rpx text-[#333] font-semibold">
        输出
      </view>
      <view class="whitespace-pre-wrap break-all rounded-12rpx bg-white p-20rpx text-24rpx text-[#666] font-mono">
        {{ formatJson(detailData.outputs, '') }}
      </view>

      <!-- 运行回放 -->
      <view class="mb-16rpx mt-32rpx flex items-center justify-between">
        <text class="text-28rpx text-[#333] font-semibold">运行回放</text>
        <text v-if="running" class="text-22rpx text-[#1677ff]">运行中，自动刷新</text>
        <text v-else-if="waiting" class="text-22rpx text-[#faad14]">等待确认，自动刷新</text>
      </view>
      <view class="mb-16rpx">
        <wd-segmented v-model:value="viewMode" :options="VIEW_OPTIONS" />
      </view>
      <RunNodeList
        v-if="viewMode === VIEW_OPTIONS[0]"
        :rows="nodeRows"
        :active="active"
        :selected-key="nodeVisible ? selectedRow?.rowKey : undefined"
        @select="handleSelectNode"
      />
      <view v-else-if="graphText">
        <GraphEditor :model-value="graphText" readonly />
      </view>
      <view v-else class="rounded-12rpx bg-white py-48rpx text-center text-26rpx text-[#999]">
        暂无编排
      </view>
    </view>

    <!-- 底部操作 -->
    <view v-if="detailData" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <view class="flex-1">
          <wd-button block variant="plain" @click="handleRefresh">
            刷新
          </wd-button>
        </view>
        <view v-if="active && hasAccessByCodes(['ai1:workflow:test'])" class="flex-1">
          <wd-button block type="danger" :loading="stopping" @click="handleStop">
            停止运行
          </wd-button>
        </view>
      </view>
    </view>

    <!-- 节点输入输出 -->
    <RunNodePopup
      v-model="nodeVisible"
      :run-id="detailData?.id"
      :row="selectedRow"
      :active="active"
    />
  </view>
</template>

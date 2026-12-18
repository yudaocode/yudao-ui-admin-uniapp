<script lang="ts" setup>
import type { AiWorkflowRunRespVO } from '@/api/ai/workflow/run'

import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createWorkflowRun, debugWorkflowRun, getWorkflowRun } from '@/api/ai/workflow/run'
import { AiWorkflowNodeTypeEnum, AiWorkflowRunStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatJson } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue: boolean
  title?: string // 弹窗标题
  workflowId?: number // 工作流编号；运行记录关联该工作流，未保存时不能运行
  graph?: string // 编辑中的图 JSON；有值时调试当前画布，否则正式运行线上版本
  versionGraph?: string // 正式运行时线上版本的图 JSON，只用于带出开始节点参数
  version?: number | null // 正式运行的线上版本号
  name?: string
  code?: string
}>(), {
  title: '测试工作流',
})
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

/** 开始节点的参数定义 */
interface StartNodeParameter {
  name: string // 参数名，即 {{start.参数名}} 中的字段
  required?: boolean // 是否必填
}

const POLL_INTERVAL = 1000 // 运行中的轮询间隔（毫秒）
const WAITING_POLL_INTERVAL = 5000 // 等待确认的轮询间隔（毫秒）
const RETRY_POLL_INTERVAL = 5000 // 加载失败后的重试间隔（毫秒）
const MAX_RETRY_COUNT = 3 // 连续加载失败的最大重试次数

const toast = useToast()
const visible = ref(false)
const starting = ref(false) // 正在提交运行
const input = ref('{}')
const run = ref<AiWorkflowRunRespVO>() // 最近一次运行
const error = ref('') // 提交或加载失败原因
let pollTimer: ReturnType<typeof setTimeout> | undefined
let openCycle = {} // 打开周期：关闭、重开、卸载时换新，作废在途请求和轮询
let failCount = 0 // 连续加载失败次数

const running = computed(() => run.value?.status === AiWorkflowRunStatusEnum.RUNNING
  || run.value?.status === AiWorkflowRunStatusEnum.WAITING) // 未结束：运行中或等待确认
const failed = computed(() => !!error.value || run.value?.status === AiWorkflowRunStatusEnum.FAILED)
const resultText = computed(() => {
  if (error.value) {
    return error.value
  }
  switch (run.value?.status) {
    case AiWorkflowRunStatusEnum.RUNNING:
      return '运行中…'
    case AiWorkflowRunStatusEnum.WAITING:
      return '等待人工确认，请在运行详情中处理'
    case AiWorkflowRunStatusEnum.SUCCESS:
      return formatJson(run.value.outputs, '{}')
    case AiWorkflowRunStatusEnum.FAILED:
      return run.value.errorMessage || '运行失败'
    case AiWorkflowRunStatusEnum.CANCELED:
      return run.value.errorMessage || '运行已取消'
    default:
      return '暂无结果'
  }
})

/** 解析开始节点的参数定义；图不合法时返回空 */
function getStartNodeParameters(): StartNodeParameter[] {
  try {
    const graph = JSON.parse(props.graph || props.versionGraph || '{}')
    const startNode = graph?.nodes?.find((node: any) => node?.type === AiWorkflowNodeTypeEnum.START)
    const parameters = startNode?.data?.config?.parameters
    return Array.isArray(parameters) ? parameters.filter((item: StartNodeParameter) => item?.name?.trim()) : []
  } catch {
    return []
  }
}

/** 构建默认输入参数：带出开始节点的必填参数 */
function buildDefaultInput() {
  if (!props.graph && !props.versionGraph) {
    return '{}'
  }
  const inputs: Record<string, string> = {}
  for (const param of getStartNodeParameters()) {
    if (param.required) {
      inputs[param.name.trim()] = ''
    }
  }
  return formatJson(inputs, '{}')
}

/** 清除轮询 */
function clearPoll() {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = undefined
  }
}

/** 作废当前打开周期：丢弃在途的提交、加载结果并停止轮询 */
function resetCycle() {
  openCycle = {}
  clearPoll()
}

/** 加载运行结果；未结束时继续轮询，加载失败时有限次重试 */
async function loadRun(runId: number, cycle: object) {
  clearPoll()
  try {
    const data = await getWorkflowRun(runId)
    if (cycle !== openCycle) {
      return
    }
    failCount = 0
    run.value = data
    if (data.status === AiWorkflowRunStatusEnum.RUNNING) {
      pollTimer = setTimeout(() => loadRun(runId, cycle), POLL_INTERVAL)
    } else if (data.status === AiWorkflowRunStatusEnum.WAITING) {
      pollTimer = setTimeout(() => loadRun(runId, cycle), WAITING_POLL_INTERVAL)
    }
  } catch {
    if (cycle !== openCycle) {
      return
    }
    failCount++
    if (failCount <= MAX_RETRY_COUNT) {
      pollTimer = setTimeout(() => loadRun(runId, cycle), RETRY_POLL_INTERVAL)
    } else {
      error.value = '运行状态多次加载失败，已停止自动刷新，可在运行记录中查看结果'
    }
  }
}

/** 执行运行：调试提交当前画布，否则正式运行线上版本，再轮询运行结果 */
async function handleTest() {
  if (!props.workflowId) {
    toast.warning('请先保存工作流，再运行')
    return
  }
  let inputs: Record<string, any>
  try {
    inputs = JSON.parse(input.value || '{}')
  } catch {
    toast.warning('输入参数不是有效的 JSON')
    return
  }
  if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs)) {
    toast.warning('输入参数必须是 JSON 对象')
    return
  }
  resetCycle()
  const cycle = openCycle
  starting.value = true
  run.value = undefined
  error.value = ''
  failCount = 0
  try {
    const runId = props.graph
      ? await debugWorkflowRun({ workflowId: props.workflowId, graph: props.graph, inputs })
      : await createWorkflowRun({ workflowId: props.workflowId, inputs })
    if (cycle !== openCycle) {
      return
    }
    await loadRun(runId, cycle)
  } catch (err: any) {
    if (cycle === openCycle) {
      error.value = err?.msg || err?.message || '运行失败，请检查参数和网络连接'
    }
  } finally {
    if (cycle === openCycle) {
      starting.value = false
    }
  }
}

/** 关闭弹窗；未结束的运行在后台继续 */
function handleClose() {
  if (running.value) {
    toast.info('工作流仍在运行，可在运行记录中查看结果')
  }
  emit('update:modelValue', false)
}

/** 查看运行详情：运行图回放、节点明细，等待确认的运行在详情中审批 */
function handleRunDetail() {
  if (!run.value) {
    return
  }
  const runId = run.value.id
  emit('update:modelValue', false)
  uni.navigateTo({ url: `/pages-ai/workflow/run/detail/index?id=${runId}` })
}

/** 同步弹窗状态：每次打开、关闭都作废上一周期，打开时重置输入和结果 */
watch(() => props.modelValue, (value) => {
  visible.value = value
  resetCycle()
  starting.value = false
  if (value) {
    input.value = buildDefaultInput()
    run.value = undefined
    error.value = ''
    failCount = 0
  }
}, { immediate: true })

/** 卸载时停止轮询 */
onBeforeUnmount(resetCycle)
</script>

<template>
  <wd-popup v-model="visible" position="bottom" custom-style="max-height: 78vh; overflow: auto;" @close="handleClose">
    <view class="bg-white">
      <view class="border-b border-[#eee] p-28rpx text-32rpx font-semibold">
        {{ title }}
      </view>
      <view class="p-24rpx">
        <wd-cell-group border>
          <wd-cell title="流程" :value="name" />
          <wd-cell title="标识" :value="code" />
          <wd-cell v-if="!graph && version" title="运行版本" :value="`线上版本 v${version}`" />
          <wd-cell title="输入参数">
            <wd-textarea
              v-model="input"
              placeholder="请输入 JSON 对象"
              :maxlength="4000"
              :disabled="starting || running"
              show-word-limit
              clearable
            />
          </wd-cell>
          <wd-cell v-if="run" title="运行状态">
            <dict-tag :type="DICT_TYPE.AI_WORKFLOW_RUN_STATUS" :value="run.status" />
            <text v-if="run.duration != null" class="ml-12rpx text-24rpx text-[#999]">
              {{ run.duration }} ms
            </text>
          </wd-cell>
          <wd-cell title="执行结果">
            <view class="min-h-160rpx whitespace-pre-wrap break-all text-26rpx" :class="failed ? 'text-[#f5222d]' : 'text-[#666]'">
              {{ resultText }}
            </view>
          </wd-cell>
        </wd-cell-group>
        <view v-if="graph" class="mt-12rpx text-22rpx text-[#999]">
          按当前编辑中的图调试，不会保存；开始节点的必填参数已自动带出
        </view>
        <view v-else-if="versionGraph" class="mt-12rpx text-22rpx text-[#999]">
          正式运行线上版本，草稿的修改需发布后才生效；开始节点的必填参数已自动带出
        </view>
        <view class="mt-24rpx">
          <wd-button block type="primary" :loading="starting || running" @click="handleTest">
            {{ running ? '运行中' : run ? '重新运行' : '运行' }}
          </wd-button>
        </view>
        <view v-if="run" class="mt-16rpx">
          <wd-button block variant="plain" @click="handleRunDetail">
            {{ run.status === AiWorkflowRunStatusEnum.WAITING ? '去确认' : '查看运行详情' }}
          </wd-button>
        </view>
      </view>
    </view>
  </wd-popup>
</template>

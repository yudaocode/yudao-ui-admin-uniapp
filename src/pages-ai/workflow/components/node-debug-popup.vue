<script lang="ts" setup>
import type { AiWorkflowNodeDebugRespVO } from '@/api/ai/workflow/run'
import type { WorkflowGraphNode } from '@/pages-ai/workflow/utils'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref, watch } from 'vue'

import { debugWorkflowNode } from '@/api/ai/workflow/run'
import { findGraphNode, getGraphNodeLabel, getNodeTypeTitle, parseWorkflowGraph } from '@/pages-ai/workflow/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatJson } from '@/utils/format'

const props = defineProps<{
  modelValue: boolean
  workflowId?: number // 工作流编号，需已保存
  graph?: string // 当前画布的图 JSON，可以是未保存的修改
  nodeId?: string // 试跑的节点编号
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const STATE_PLACEHOLDER = '例如 {"start": {"city": "杭州"}}' // 上游输出的示例；须用动态绑定，小程序模板会解析静态属性里的 {{}}
const REFERENCE_PATTERN = /\{\{\s*([\w-]+)\.([\w-]+(?:\.[\w-]+)*)\s*\}\}/ // 引用表达式 {{节点编号.字段路径}}，同后端 AiWorkflowGraphParser

const toast = useToast()
const visible = ref(false)
const running = ref(false)
const stateText = ref('') // 手填的上游输出 JSON：key 为节点编号，value 为该节点的输出
const result = ref<AiWorkflowNodeDebugRespVO>()

const node = computed<WorkflowGraphNode | undefined>(() => {
  const { graph } = parseWorkflowGraph(props.graph)
  return graph ? findGraphNode(graph, props.nodeId) : undefined
})

/** 收集配置里的全部引用，生成上游输出的骨架：节点编号 → 字段路径（多级字段生成嵌套对象） */
function buildStateSkeleton(config?: Record<string, any>) {
  const state: Record<string, any> = {}
  const text = JSON.stringify(config || {})
  const pattern = new RegExp(REFERENCE_PATTERN.source, 'g')
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const path = match[2].split('.')
    state[match[1]] ??= {}
    let target = state[match[1]]
    path.forEach((key, index) => {
      if (index === path.length - 1) {
        target[key] ??= ''
        return
      }
      if (typeof target[key] !== 'object' || target[key] === null) {
        target[key] = {}
      }
      target = target[key]
    })
  }
  return state
}

/** 按当前节点配置重新生成上游输出 */
function resetState() {
  stateText.value = formatJson(buildStateSkeleton(node.value?.data?.config), '{}')
}

/** 试跑：上游输出需为 JSON 对象 */
async function handleRun() {
  if (!props.workflowId || !props.graph || !node.value) {
    toast.warning('节点不存在，请重新打开试跑')
    return
  }
  let state: Record<string, any>
  try {
    state = stateText.value.trim() ? JSON.parse(stateText.value) : {}
  } catch {
    toast.warning('上游输出不是合法的 JSON')
    return
  }
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    toast.warning('上游输出需为 JSON 对象，key 为节点编号')
    return
  }
  running.value = true
  try {
    const data = await debugWorkflowNode({
      workflowId: props.workflowId,
      graph: props.graph,
      nodeKey: node.value.id,
      state,
    })
    result.value = data
  } finally {
    running.value = false
  }
}

/** 关闭弹层：试跑中不能关闭 */
function handleClose() {
  if (running.value) {
    return
  }
  visible.value = false
}

/** 同步弹层状态：打开时按节点配置生成上游输出骨架 */
watch(() => props.modelValue, (value) => {
  visible.value = value
  if (value) {
    result.value = undefined
    resetState()
  }
}, { immediate: true })

/** 弹层关闭时通知父组件 */
watch(visible, (value) => {
  if (!value) {
    emit('update:modelValue', false)
  }
})
</script>

<template>
  <!-- 单节点试跑：按当前画布只执行一个节点，不落运行记录 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    :close-on-click-modal="!running"
    custom-style="border-radius: 32rpx 32rpx 0 0; max-height: 86vh; overflow-y: auto;"
  >
    <view class="px-24rpx pb-32rpx pt-24rpx">
      <view class="mb-20rpx flex items-center justify-between gap-16rpx">
        <view class="min-w-0 flex-1">
          <view class="truncate text-32rpx text-[#222] font-semibold">
            试跑：{{ node ? getGraphNodeLabel(node) : nodeId }}
          </view>
          <view v-if="node" class="mt-4rpx text-22rpx text-[#999]">
            {{ getNodeTypeTitle(node.type) }} · {{ node.id }}
          </view>
        </view>
        <wd-icon name="close" size="36rpx" :color="running ? '#ddd' : '#999'" @click="handleClose" />
      </view>

      <view class="rounded-12rpx bg-[#f0f5ff] p-20rpx text-22rpx text-[#1677ff] leading-34rpx">
        只执行这个节点，上游节点的输出需要手填；key 为节点编号，value 为该节点的输出
      </view>

      <!-- 上游输出 -->
      <view class="mt-24rpx overflow-hidden rounded-12rpx bg-white">
        <view class="flex items-center justify-between px-24rpx pt-20rpx">
          <text class="text-28rpx text-[#333] font-semibold">上游输出</text>
          <wd-button size="small" variant="text" :disabled="running" @click="resetState">
            按引用重新生成
          </wd-button>
        </view>
        <view class="px-24rpx pb-16rpx">
          <wd-textarea v-model="stateText" :placeholder="STATE_PLACEHOLDER" :maxlength="-1" auto-height :disabled="running" />
        </view>
      </view>

      <!-- 试跑结果 -->
      <view v-if="result" class="mt-24rpx overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <wd-cell title="节点状态">
            <dict-tag :type="DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS" :value="result.status" />
            <text class="ml-12rpx text-24rpx text-[#999]">{{ result.duration }} ms</text>
          </wd-cell>
          <wd-cell title="输入">
            <view class="whitespace-pre-wrap break-all text-left text-24rpx text-[#666]">
              {{ formatJson(result.inputs, '{}') }}
            </view>
          </wd-cell>
          <wd-cell v-if="result.errorMessage" title="失败原因">
            <view class="whitespace-pre-wrap break-all text-left text-24rpx text-[#f5222d]">
              {{ result.errorMessage }}
            </view>
          </wd-cell>
          <wd-cell v-else title="输出">
            <view class="whitespace-pre-wrap break-all text-left text-24rpx text-[#666]">
              {{ formatJson(result.outputs, '{}') }}
            </view>
          </wd-cell>
        </wd-cell-group>
      </view>

      <view class="mt-28rpx">
        <wd-button block type="primary" :loading="running" @click="handleRun">
          {{ result ? '重新试跑' : '试跑' }}
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

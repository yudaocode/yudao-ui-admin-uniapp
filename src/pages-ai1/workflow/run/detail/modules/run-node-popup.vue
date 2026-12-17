<script lang="ts" setup>
import type { WorkflowRunNodeRow } from './run-node'
import type { AiWorkflowRunNodeRespVO } from '@/api/ai1/workflow/run'

import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { getWorkflowRunNode } from '@/api/ai1/workflow/run'
import AsrAudioPlayer from '@/pages-ai1/asr/components/asr-audio-player.vue'
import { getNodeTypeTitle } from '@/pages-ai1/workflow/utils'
import { AiWorkflowNodeTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime, formatMsDuration } from '@/utils/date'
import { formatJson } from '@/utils/format'

import { getRunImageUrl, getRunMediaUrl } from './run-node'

const props = defineProps<{
  modelValue: boolean
  runId?: number // 运行编号
  row?: WorkflowRunNodeRow // 查看的节点行
  active?: boolean // 运行未结束
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const AUDIO_NODE_TYPES: string[] = [AiWorkflowNodeTypeEnum.SPEECH, AiWorkflowNodeTypeEnum.MUSIC] // 输出音频的节点类型：语音合成、生成音乐

const loading = ref(false)
const detail = ref<AiWorkflowRunNodeRespVO>() // 节点输入输出快照
let unmounted = false

const visible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
})
const imageUrl = computed(() => props.row?.nodeType === AiWorkflowNodeTypeEnum.IMAGE ? getRunImageUrl(detail.value?.outputs) : undefined)
const audioUrl = computed(() => AUDIO_NODE_TYPES.includes(props.row?.nodeType || '') ? getRunMediaUrl(detail.value?.outputs) : undefined)
const videoUrl = computed(() => props.row?.nodeType === AiWorkflowNodeTypeEnum.VIDEO ? getRunMediaUrl(detail.value?.outputs) : undefined)

/** 加载节点输入输出快照；循环体内的节点按轮次 */
async function loadDetail() {
  const { runId, row } = props
  if (!runId || !row || row.status === undefined) {
    return
  }
  loading.value = true
  try {
    const data = await getWorkflowRunNode(runId, row.nodeKey, row.iterationIndex)
    // 关闭或切换节点后返回的快照不再回写
    if (!unmounted && props.modelValue && props.row?.rowKey === row.rowKey) {
      detail.value = data
    }
  } finally {
    loading.value = false
  }
}

/** 打开、切换节点时重新加载；轮询中节点状态变化后刷新快照 */
watch(() => [props.modelValue, props.row?.rowKey, props.row?.status], ([value], old) => {
  if (!value) {
    return
  }
  if (!old?.[0] || old[1] !== props.row?.rowKey) {
    detail.value = undefined
  }
  loadDetail()
})

/** 卸载 */
onBeforeUnmount(() => {
  unmounted = true
})
</script>

<template>
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="border-radius: 32rpx 32rpx 0 0; max-height: 86vh; overflow-y: auto;"
  >
    <view v-if="row" class="px-24rpx pb-32rpx pt-24rpx">
      <view class="mb-20rpx flex items-center justify-between gap-16rpx">
        <text class="min-w-0 flex-1 truncate text-32rpx text-[#222] font-semibold">{{ row.label }}</text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>
      <view class="overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <wd-cell title="节点类型" :value="getNodeTypeTitle(row.nodeType)" />
          <wd-cell title="节点编号" :value="row.nodeKey" />
          <wd-cell
            v-if="row.iterationIndex !== undefined && row.iterationIndex >= 0"
            title="循环轮次"
            :value="`第 ${row.iterationIndex + 1} 轮`"
          />
          <wd-cell title="状态">
            <dict-tag v-if="row.status !== undefined" :type="DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS" :value="row.status" />
            <text v-else>{{ active ? '未开始' : '未执行' }}</text>
          </wd-cell>
          <wd-cell title="开始时间" :value="formatDateTime(row.startTime)" />
          <wd-cell title="结束时间" :value="formatDateTime(row.endTime)" />
          <wd-cell title="耗时" :value="formatMsDuration(row.duration)" />
          <wd-cell v-if="row.retryCount" title="重试次数" :value="`${row.retryCount} 次`" />
        </wd-cell-group>
      </view>

      <view v-if="row.status === undefined" class="mt-24rpx text-center text-26rpx text-[#999]">
        节点未执行，没有输入输出
      </view>
      <template v-else>
        <view v-if="row.errorMessage" class="mt-24rpx whitespace-pre-wrap break-all rounded-12rpx bg-[#fff1f0] p-20rpx text-24rpx text-[#f5222d]">
          {{ row.errorMessage }}
        </view>
        <view v-if="loading && !detail" class="mt-24rpx text-center text-26rpx text-[#999]">
          加载中...
        </view>
        <template v-else>
          <!-- 节点输入 -->
          <view class="mb-12rpx mt-24rpx text-26rpx text-[#333] font-semibold">
            节点输入
          </view>
          <view class="whitespace-pre-wrap break-all rounded-12rpx bg-[#f7f8fa] p-20rpx text-24rpx text-[#666] font-mono">
            {{ formatJson(detail?.inputs, '') }}
          </view>

          <!-- 节点输出：生图预览图片，语音合成、生成音乐播放音频，生成视频播放视频 -->
          <view class="mb-12rpx mt-24rpx text-26rpx text-[#333] font-semibold">
            节点输出
          </view>
          <view v-if="imageUrl" class="mb-16rpx">
            <wd-img :src="imageUrl" width="100%" height="360rpx" mode="aspectFit" radius="12rpx" enable-preview />
          </view>
          <view v-else-if="audioUrl" class="mb-16rpx">
            <AsrAudioPlayer :src="audioUrl" :name="row.label" />
          </view>
          <view v-else-if="videoUrl" class="mb-16rpx">
            <video :src="videoUrl" class="h-360rpx w-full rounded-12rpx" controls />
          </view>
          <view class="whitespace-pre-wrap break-all rounded-12rpx bg-[#f7f8fa] p-20rpx text-24rpx text-[#666] font-mono">
            {{ formatJson(detail?.outputs, '') }}
          </view>
        </template>
      </template>
    </view>
  </wd-popup>
</template>

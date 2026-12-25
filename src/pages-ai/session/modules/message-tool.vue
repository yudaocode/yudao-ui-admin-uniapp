<script lang="ts" setup>
import type { SessionMessageToolCall } from '@/api/ai/session/message'

import { computed, inject, ref, watch } from 'vue'

import { AI_SHOW_TOOL_PROCESS_KEY } from '@/pages-ai/utils'
import { AiToolCallStatusEnum, AiToolConfirmStatusEnum } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'

const props = defineProps<{
  toolCall: SessionMessageToolCall // 工具调用
  confirmable?: boolean // 待确认时是否可以在这里允许、拒绝；否则只提示等待
  confirmExpired?: boolean // 确认是否已失效：所在回复已停止、失败，或之后已有新消息
  confirming?: boolean // 确认是否正在提交
}>()

const emit = defineEmits<{
  confirm: [approved: boolean] // 允许、拒绝
}>()

const pending = computed(() => props.toolCall.status === AiToolCallStatusEnum.RUNNING
  && props.toolCall.confirmStatus === AiToolConfirmStatusEnum.WAITING) // 是否待确认：还没有决定
const waiting = computed(() => pending.value && !props.confirmExpired) // 是否在等待用户确认：待确认且没有失效
const showProcess = inject(AI_SHOW_TOOL_PROCESS_KEY, ref(true)) // 是否展示入参与结果，由会话页按 Agent 的设置注入
const expanded = ref(showProcess.value && props.toolCall.status === AiToolCallStatusEnum.RUNNING && !pending.value) // 是否展开入参与结果；历史消息、已失效的确认默认收起

/** 执行结束时，自动收起一次 */
watch(() => props.toolCall.status, (_, oldStatus) => {
  if (oldStatus === AiToolCallStatusEnum.RUNNING) {
    expanded.value = false
  }
})

const statusInfo = computed(() => {
  if (pending.value) {
    return {
      label: '已失效',
      color: '#999',
    }
  }
  // 发起确认的片段只记录决定：允许后的执行过程在续接的回复里
  if (props.toolCall.ask?.confirm && props.toolCall.confirmStatus === AiToolConfirmStatusEnum.APPROVED) {
    return {
      label: '已允许',
      color: '#52c41a',
    }
  }
  switch (props.toolCall.confirmStatus) {
    case AiToolConfirmStatusEnum.REJECTED:
      return {
        label: '已拒绝',
        color: '#fa8c16',
      }
    case AiToolConfirmStatusEnum.EXPIRED:
      return {
        label: '已失效',
        color: '#999',
      }
    case AiToolConfirmStatusEnum.CANCELED:
      return {
        label: '未执行',
        color: '#999',
      }
  }
  switch (props.toolCall.status) {
    case AiToolCallStatusEnum.SUCCESS:
      return undefined
    case AiToolCallStatusEnum.RUNNING:
      return {
        label: '执行中',
        color: '#1677ff',
      }
    case AiToolCallStatusEnum.FAILED:
      return {
        label: '失败',
        color: '#f5222d',
      }
    default:
      return {
        label: '结果未知',
        color: '#fa8c16',
      }
  }
}) // 状态展示：成功时不展示；没有执行的（用户拒绝、没有确认就发了新消息、等待确认时停止）给出原因
const inputText = computed(() => JSON.stringify(props.toolCall.input ?? {}, null, 2))
const costText = computed(() => {
  const { startTime, endTime } = props.toolCall
  if (!startTime || !endTime) {
    return ''
  }
  return formatMsDuration(endTime - startTime)
})

/** 点击标题行：Agent 关闭「展示工具调用」时不展开 */
function handleToggle() {
  expanded.value = showProcess.value && !expanded.value
}
</script>

<template>
  <!-- 工具调用：执行时展开，结束后自动收起一次，之后由用户点击切换；Agent 关闭「展示工具调用」时只展示标题行。
       调用前需要用户确认的工具，等待确认时展示确认卡（工具名、入参、允许 / 拒绝），本轮回复随即结束，确认后另起续接 -->
  <view v-if="waiting" class="my-8rpx border border-[#ffd591] rounded-16rpx border-solid bg-[#fff7e6] px-24rpx py-20rpx">
    <view class="flex items-center gap-12rpx">
      <wd-icon name="exclamation-circle-fill" size="30rpx" color="#fa8c16" />
      <text class="shrink-0 text-27rpx text-[#333] font-semibold">工具调用待确认</text>
      <text class="ml-auto min-w-0 truncate text-22rpx text-[#999]">
        {{ toolCall.title ? `${toolCall.title} · ${toolCall.name}` : toolCall.name }}
      </text>
    </view>
    <view class="mb-10rpx mt-14rpx text-24rpx text-[#666]">
      Agent 请求调用以下工具，允许后执行并继续回复：
    </view>
    <view class="tool-pre">
      {{ inputText }}
    </view>
    <view class="mt-16rpx flex items-center gap-16rpx">
      <text class="mr-auto text-22rpx text-[#999]">{{ confirmable ? '等待你的确认…' : '等待确认…' }}</text>
      <template v-if="confirmable">
        <wd-button size="small" variant="plain" :disabled="confirming" @click="emit('confirm', false)">
          拒绝
        </wd-button>
        <wd-button size="small" type="primary" :loading="confirming" @click="emit('confirm', true)">
          允许
        </wd-button>
      </template>
    </view>
  </view>
  <view v-else>
    <view class="max-w-full inline-flex items-center gap-8rpx py-6rpx text-24rpx text-[#999]" @click="handleToggle">
      <wd-icon
        v-if="showProcess"
        name="arrow-right"
        size="22rpx"
        color="#999"
        :custom-class="expanded ? 'rotate-90 transition-transform' : 'transition-transform'"
      />
      <wd-icon v-else name="tool" size="22rpx" color="#999" />
      <text class="min-w-0 truncate">{{ toolCall.title || toolCall.name }}</text>
      <!-- 成功时只给耗时，其它状态给出文案 -->
      <text v-if="statusInfo" class="shrink-0" :style="{ color: statusInfo.color }">{{ statusInfo.label }}</text>
      <text v-else-if="costText" class="shrink-0">{{ costText }}</text>
    </view>
    <!-- 入参与结果 -->
    <view v-if="showProcess && expanded" class="mb-12rpx ml-8rpx border-l-4rpx border-l-[#eee] border-l-solid pl-20rpx text-24rpx text-[#999] leading-40rpx">
      <view class="mb-6rpx">
        工具 {{ toolCall.name }}<text v-if="costText"> · 耗时 {{ costText }}</text><text v-if="toolCall.confirmStatus === AiToolConfirmStatusEnum.APPROVED"> · 已由用户允许</text>
      </view>
      <view class="mb-6rpx">
        入参
      </view>
      <view class="tool-pre">
        {{ inputText }}
      </view>
      <template v-if="toolCall.output">
        <view class="mb-6rpx mt-12rpx">
          结果
        </view>
        <view class="tool-pre">
          {{ toolCall.output }}
        </view>
      </template>
      <template v-if="toolCall.error">
        <view class="mb-6rpx mt-12rpx text-[#f5222d]">
          错误
        </view>
        <view class="tool-pre text-[#f5222d]">
          {{ toolCall.error }}
        </view>
      </template>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.tool-pre {
  max-height: 480rpx;
  padding: 12rpx 16rpx;
  overflow: auto;
  font-family: monospace;
  font-size: 22rpx;
  line-height: 1.6;
  word-break: break-all;
  white-space: pre-wrap;
  background: #f7f8fa;
  border-radius: 8rpx;
}
</style>

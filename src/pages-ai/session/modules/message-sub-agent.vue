<script lang="ts" setup>
import type { SessionMessageNotice, SessionMessageToolCall } from '@/api/ai/session/message'

import { computed, inject, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { stopSessionMessageMy } from '@/api/ai/session/message'
import { AI_SESSION_SUB_AGENT_KEY } from '@/pages-ai/utils'
import { AiSessionMessageStatusEnum, AiToolCallStatusEnum, DICT_TYPE } from '@/utils/constants'

const props = defineProps<{
  toolCall?: SessionMessageToolCall // call_agent 的调用
  notice?: SessionMessageNotice // 后台子 Agent 的结束通知
}>()

const toast = useToast()
const subAgentView = inject(AI_SESSION_SUB_AGENT_KEY, undefined) // 根会话页面提供的子会话查看；没有时不提供查看

const subAgent = computed(() => props.toolCall?.subAgent)
const sessionId = computed(() => props.notice?.sessionId ?? subAgent.value?.sessionId)
const agentName = computed(() => props.notice?.agentName ?? subAgent.value?.agentName ?? props.toolCall?.input?.subagent_type ?? '')
const description = computed(() => props.notice?.description ?? (props.toolCall?.input?.description as string | undefined))
const background = computed(() => !props.notice && !!subAgent.value?.background)

/** 子会话的状态：通知、已补齐的状态优先；流式接收期间按工具状态推断 */
const status = computed<number | undefined>(() => {
  if (props.notice) {
    return props.notice.status
  }
  if (subAgent.value?.status != null) {
    return subAgent.value.status
  }
  switch (props.toolCall?.status) {
    case AiToolCallStatusEnum.RUNNING:
      return AiSessionMessageStatusEnum.GENERATING
    case AiToolCallStatusEnum.SUCCESS:
      // 后台执行时，工具成功只代表已启动
      return background.value ? AiSessionMessageStatusEnum.GENERATING : AiSessionMessageStatusEnum.SUCCESS
    case AiToolCallStatusEnum.FAILED:
      return AiSessionMessageStatusEnum.FAILED
    default:
      return undefined
  }
})

const stoppable = computed(() => background.value && !!subAgent.value?.messageId
  && status.value === AiSessionMessageStatusEnum.GENERATING) // 只有后台子 Agent 可以单独停止；同步子 Agent 随上层回复停止
const stopping = ref(false)

/** 停止后台子 Agent：只停止这一条，结果以通知回到上层 */
async function handleStop() {
  const { messageId, sessionId: subSessionId } = subAgent.value!
  stopping.value = true
  try {
    await stopSessionMessageMy(messageId, subSessionId)
    toast.success('已请求停止')
  } finally {
    stopping.value = false
  }
}

/** 查看只读子会话 */
function handleView() {
  if (sessionId.value == null) {
    return
  }
  subAgentView?.open(sessionId.value, description.value ? `${agentName.value} · ${description.value}` : agentName.value)
}
</script>

<template>
  <!-- 子 Agent：call_agent 的调用卡片，或后台子 Agent 的结束通知；可查看只读子会话，后台运行中可停止 -->
  <view class="my-8rpx border border-[#eee] rounded-16rpx border-solid bg-[#fafafa] px-24rpx py-16rpx text-24rpx text-[#999]">
    <view class="flex items-center gap-10rpx">
      <wd-icon name="branch" size="24rpx" color="#1677ff" />
      <text class="min-w-0 flex-1 truncate text-[#666] font-medium">
        {{ notice ? '后台结果' : '子 Agent' }} · {{ agentName }}
      </text>
      <wd-tag v-if="background" variant="plain">
        后台
      </wd-tag>
      <dict-tag v-if="status != null" :type="DICT_TYPE.AI_SESSION_MESSAGE_STATUS" :value="status" />
      <text v-else class="shrink-0 text-[#fa8c16]">结果未知</text>
    </view>
    <view v-if="description" class="mt-6rpx break-all leading-38rpx">
      {{ description }}
    </view>
    <view v-if="toolCall?.error" class="mt-6rpx break-all text-[#f5222d] leading-38rpx">
      {{ toolCall.error }}
    </view>
    <view v-if="stoppable || (subAgentView && sessionId != null)" class="mt-12rpx flex items-center justify-end gap-16rpx">
      <wd-button v-if="stoppable" size="small" type="danger" variant="plain" :loading="stopping" @click="handleStop">
        停止
      </wd-button>
      <wd-button v-if="subAgentView && sessionId != null" size="small" variant="plain" @click="handleView">
        查看
      </wd-button>
    </view>
  </view>
</template>

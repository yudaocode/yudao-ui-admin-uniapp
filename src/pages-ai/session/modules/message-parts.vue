<script lang="ts" setup>
import type { AiSessionMessageAnswerReqVO, SessionMessageAsk, SessionMessagePart } from '@/api/ai/session/message'

import { computed } from 'vue'

import YdMarkdown from '@/pages-ai/components/yd-markdown/yd-markdown.vue'
import { AI_SUB_AGENT_TOOL_NAME, AiSessionMessagePartTypeEnum } from '@/utils/constants'

import MessageAsk from './message-ask.vue'
import MessageReasoning from './message-reasoning.vue'
import MessageSubAgent from './message-sub-agent.vue'
import MessageTodo from './message-todo.vue'
import MessageTool from './message-tool.vue'

const props = defineProps<{
  parts: SessionMessagePart[] // 消息片段
  generating?: boolean // 是否生成中，生成中时最后一个思考块展开
  toolConfirmable?: boolean // 提问、待确认的工具调用是否可以在这里回答、允许、拒绝
  toolConfirmExpired?: boolean // 提问、待确认的工具调用是否已失效
  confirmingPartId?: string // 正在提交确认的片段编号
  answering?: boolean // 回答是否正在提交
}>()

const emit = defineEmits<{
  confirmTool: [part: SessionMessagePart, approved: boolean] // 允许、拒绝待确认的工具调用
  answer: [ask: SessionMessageAsk, answers: AiSessionMessageAnswerReqVO['answers']] // 回答提问
}>()

/** 是否最后一个片段 */
function isLastPart(part: SessionMessagePart) {
  return props.parts[props.parts.length - 1] === part
}

const latestTodoPart = computed(() => [...props.parts].reverse().find(part => part.toolCall?.todos)) // 最新一份任务清单所在的片段
</script>

<template>
  <!-- 助手消息片段：思考、工具为次要信息，正文为主 -->
  <view class="min-w-0 flex flex-col gap-6rpx">
    <template v-for="part in parts" :key="part.id">
      <!-- 思考过程 -->
      <MessageReasoning
        v-if="part.type === AiSessionMessagePartTypeEnum.REASONING"
        :reasoning="part.text"
        :active="generating && isLastPart(part)"
      />
      <!-- 向用户提问：ask_question 登记成功的片段；工具调用确认由下面的工具调用展示 -->
      <MessageAsk
        v-else-if="part.type === AiSessionMessagePartTypeEnum.TOOL && part.toolCall?.ask && !part.toolCall.ask.confirm"
        :ask="part.toolCall.ask"
        :answerable="toolConfirmable"
        :expired="toolConfirmExpired"
        :submitting="answering"
        @submit="answers => emit('answer', part.toolCall!.ask!, answers)"
      />
      <!-- 任务进度：只在最新一份清单的位置展示，之前的清单已被覆盖 -->
      <template v-else-if="part.type === AiSessionMessagePartTypeEnum.TOOL && part.toolCall?.todos">
        <MessageTodo v-if="part.id === latestTodoPart?.id" :todos="part.toolCall.todos" />
      </template>
      <!-- 子 Agent：call_agent 的调用、后台子 Agent 的结束通知 -->
      <MessageSubAgent
        v-else-if="part.type === AiSessionMessagePartTypeEnum.TOOL && part.toolCall?.name === AI_SUB_AGENT_TOOL_NAME"
        :tool-call="part.toolCall"
      />
      <MessageSubAgent
        v-else-if="part.type === AiSessionMessagePartTypeEnum.NOTICE && part.notice"
        :notice="part.notice"
      />
      <!-- 工具调用 -->
      <MessageTool
        v-else-if="part.type === AiSessionMessagePartTypeEnum.TOOL && part.toolCall"
        :tool-call="part.toolCall"
        :confirmable="toolConfirmable"
        :confirm-expired="toolConfirmExpired"
        :confirming="confirmingPartId === part.id"
        @confirm="approved => emit('confirmTool', part, approved)"
      />
      <!-- 正文 -->
      <YdMarkdown
        v-else-if="part.type === AiSessionMessagePartTypeEnum.TEXT && part.text"
        :content="part.text"
      />
    </template>
  </view>
</template>

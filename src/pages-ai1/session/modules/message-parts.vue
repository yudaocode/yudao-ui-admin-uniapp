<script lang="ts" setup>
import type { SessionMessagePart } from '@/api/ai1/session/message'

import YdMarkdown from '@/pages-ai1/components/yd-markdown/yd-markdown.vue'
import { AiSessionMessagePartTypeEnum } from '@/utils/constants'

import MessageReasoning from './message-reasoning.vue'
import MessageTool from './message-tool.vue'

const props = defineProps<{
  parts: SessionMessagePart[] // 消息片段
  generating?: boolean // 是否生成中，生成中时最后一个思考块展开
}>()

/** 是否最后一个片段 */
function isLastPart(part: SessionMessagePart) {
  return props.parts[props.parts.length - 1] === part
}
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
      <!-- 工具调用 -->
      <MessageTool
        v-else-if="part.type === AiSessionMessagePartTypeEnum.TOOL && part.toolCall"
        :tool-call="part.toolCall"
      />
      <!-- 正文 -->
      <YdMarkdown
        v-else-if="part.type === AiSessionMessagePartTypeEnum.TEXT && part.text"
        :content="part.text"
      />
    </template>
  </view>
</template>

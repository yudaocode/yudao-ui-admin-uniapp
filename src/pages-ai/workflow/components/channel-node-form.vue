<script lang="ts" setup>
import type { AiChannelRespVO } from '@/api/ai/channel'
import type { WorkflowGraphNode } from '@/pages-ai/workflow/utils'

import { computed, inject, onMounted, ref } from 'vue'

import { getSimpleChannelList } from '@/api/ai/channel'
import { getDictLabel } from '@/hooks/useDict'
import ChannelFormPicker from '@/pages-ai/channel/components/channel-form-picker.vue'
import { WORKFLOW_GRAPH_EDITOR_KEY, WORKFLOW_TOOL_TIMEOUTS } from '@/pages-ai/workflow/utils'
import { AiWorkflowNodeTypeEnum, DICT_TYPE } from '@/utils/constants'
import { toFiniteNumber } from '@/utils/number'

const props = defineProps<{
  node: WorkflowGraphNode // 当前渠道消息节点
}>()
const emit = defineEmits<{
  pickRef: [key: string] // 为配置字段插入引用
}>()

const TITLE_PLACEHOLDER = '选填，例如：{{start.title}}' // 须用动态绑定，小程序模板会解析静态属性里的 {{}}
const CONTENT_PLACEHOLDER = '例如：{{llm_1.text}}'

const timeout = WORKFLOW_TOOL_TIMEOUTS[AiWorkflowNodeTypeEnum.CHANNEL]
const editor = inject(WORKFLOW_GRAPH_EDITOR_KEY)
const channels = ref<AiChannelRespVO[]>([])
const loaded = ref(false)

const config = computed(() => props.node.data?.config || {})
const channelOptions = computed(() => {
  const options = channels.value.map((channel) => {
    const typeLabel = getDictLabel(DICT_TYPE.AI_CHANNEL_TYPE, channel.type)
    return {
      id: channel.id,
      name: typeLabel ? `${channel.name}（${typeLabel}）` : channel.name,
    }
  })
  const channelId = config.value.channelId
  if (channelId != null && !options.some(item => item.id === channelId)) {
    options.unshift({ id: channelId, name: loaded.value ? `渠道 #${channelId}（不在可用列表）` : `渠道 #${channelId}` })
  }
  return options
}) // 渠道选项：名称带渠道类型；已选渠道不可用时保留编号
const outputHint = computed(() => `推送失败时节点失败，不重试；输出：{{${props.node.id}.success}}`)

/** 修改配置字段 */
function setConfig(key: string, value: unknown) {
  editor?.setConfig(props.node.id, key, value)
}

/** 选择渠道：名称只用于节点卡片的摘要 */
function handleChannelChange(value?: number) {
  setConfig('channelId', value)
  editor?.setResourceName('channels', value, channels.value.find(channel => channel.id === value)?.name)
}

/** 初始化 */
onMounted(async () => {
  try {
    channels.value = await getSimpleChannelList()
  } finally {
    loaded.value = true
  }
})
</script>

<template>
  <view class="mt-24rpx">
    <!-- 渠道与消息 -->
    <view class="overflow-hidden rounded-12rpx">
      <wd-cell-group border>
        <ChannelFormPicker
          :model-value="config.channelId"
          label-width="170rpx"
          :options="channelOptions"
          @update:model-value="handleChannelChange"
        />
        <wd-form-item title="标题" title-width="170rpx">
          <wd-input :model-value="config.title ?? ''" :placeholder="TITLE_PLACEHOLDER" :maxlength="200" @update:model-value="value => setConfig('title', value)" />
        </wd-form-item>
        <wd-form-item title="消息内容" title-width="170rpx">
          <wd-textarea :model-value="config.content ?? ''" :placeholder="CONTENT_PLACEHOLDER" :maxlength="-1" auto-height @update:model-value="value => setConfig('content', value)" />
        </wd-form-item>
        <wd-form-item title="超时（秒）" title-width="170rpx">
          <wd-input-number
            :model-value="config.timeoutSeconds ?? ''"
            allow-null
            :min="1"
            :max="timeout.max"
            :step="1"
            :precision="0"
            :placeholder="`默认 ${timeout.default}`"
            @update:model-value="value => setConfig('timeoutSeconds', toFiniteNumber(value))"
          />
        </wd-form-item>
      </wd-cell-group>
      <view class="flex justify-end gap-16rpx bg-white px-24rpx py-12rpx">
        <wd-button size="small" variant="plain" @click="emit('pickRef', 'title')">
          标题插入引用
        </wd-button>
        <wd-button size="small" variant="plain" @click="emit('pickRef', 'content')">
          内容插入引用
        </wd-button>
      </view>
    </view>

    <view class="mt-12rpx px-8rpx text-22rpx text-[#999] leading-34rpx">
      <view>列出你自己的、已启用的消息渠道；运行时按发起用户校验，其他人运行这个工作流时不能使用你的渠道</view>
      <view>{{ outputHint }}</view>
    </view>
  </view>
</template>

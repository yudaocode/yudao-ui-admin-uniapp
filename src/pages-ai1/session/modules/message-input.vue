<script lang="ts" setup>
import type { AiModelRespVO } from '@/api/ai1/model/model'

import { computed, ref } from 'vue'

import { getReasoningLevelLabel } from '@/pages-ai1/utils'
import { getFileNameFromUrl } from '@/utils/download'

const props = defineProps<{
  disabled?: boolean // 是否禁用：没有可用的 Agent
  streaming?: boolean // 是否正在接收：接收中展示停止按钮，不可发送
  stopRequested?: boolean // 是否已点击停止，等待服务端终态
  webSearchEnabled?: boolean // Agent 是否开启联网搜索
  reasoningLevels: string[] // 生效模型可选的思考档位，为空时不展示
  modelId?: number // 会话模型，为空时使用 Agent 的默认模型
  modelList: AiModelRespVO[] // 可选的对话模型
  remote?: boolean // 是否为远端 A2A 的 Agent：不展示会话模型与附件（附件不会转发给远端）
}>()

const emit = defineEmits<{
  'send': [] // 发送
  'stop': [] // 停止生成
  'update:modelId': [modelId?: number] // 修改会话模型
}>()

const ATTACHMENT_LIMIT = 5 // 附件数量上限
const ATTACHMENT_MAX_SIZE = 10 // 单个附件大小上限，单位：MB
const ATTACHMENT_FILE_TYPES = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx', 'ppt', 'pptx', 'csv', 'md']

const prompt = defineModel<string>({ required: true }) // 输入框内容
const attachmentUrls = defineModel<string[]>('attachmentUrls', { required: true }) // 本轮附件
const webSearch = defineModel<boolean>('webSearch', { required: true })
const reasoningLevel = defineModel<string>('reasoningLevel') // 本轮思考档位

const attachmentVisible = ref(false)
const modelSheetVisible = ref(false)
const reasoningSheetVisible = ref(false)
const canSend = computed(() => !props.disabled && !props.streaming && !!prompt.value.trim())
const modelName = computed(() => props.modelList.find(item => item.id === props.modelId)?.name || 'Agent 默认模型')
const modelActions = computed(() => [
  { name: 'Agent 默认模型', value: undefined, color: props.modelId ? undefined : '#1677ff' },
  ...props.modelList.map(item => ({
    name: item.name || item.model || '',
    value: item.id,
    color: item.id === props.modelId ? '#1677ff' : undefined,
  })),
]) // 模型选项：首项恢复 Agent 默认模型
const reasoningActions = computed(() => props.reasoningLevels.map(level => ({
  name: `思考 · ${getReasoningLevelLabel(level)}`,
  value: level,
  color: level === reasoningLevel.value ? '#1677ff' : undefined,
})))

/** 打开模型选择 */
function openModelSheet() {
  if (props.disabled || props.streaming) {
    return
  }
  modelSheetVisible.value = true
}

/** 选择模型 */
function handleModelSelect({ item }: { item: { value?: number } }) {
  if (item.value !== props.modelId) {
    emit('update:modelId', item.value)
  }
}

/** 打开思考档位选择 */
function openReasoningSheet() {
  if (props.streaming) {
    return
  }
  reasoningSheetVisible.value = true
}

/** 选择思考档位 */
function handleReasoningSelect({ item }: { item: { value: string } }) {
  reasoningLevel.value = item.value
}

/** 打开附件上传 */
function openAttachment() {
  if (props.disabled || props.streaming) {
    return
  }
  attachmentVisible.value = true
}

/** 移除本轮附件 */
function handleRemoveAttachment(index: number) {
  attachmentUrls.value = attachmentUrls.value.filter((_, i) => i !== index)
}

/** 提交发送 */
function handleSubmit() {
  if (canSend.value) {
    emit('send')
  }
}
</script>

<template>
  <!-- 输入区：消息输入、会话模型、思考档位、联网搜索、附件、发送 / 停止 -->
  <view class="px-24rpx pb-[calc(18rpx+env(safe-area-inset-bottom))] pt-10rpx">
    <view class="rounded-32rpx bg-white px-22rpx pb-18rpx pt-20rpx shadow-[0_12rpx_48rpx_rgba(0,0,0,0.08)]">
      <!-- 本轮附件 -->
      <view v-if="attachmentUrls.length" class="mb-14rpx flex flex-wrap gap-10rpx">
        <view
          v-for="(url, index) in attachmentUrls"
          :key="url"
          class="max-w-full flex items-center gap-8rpx rounded-full bg-[#f5f5f5] px-14rpx py-8rpx"
        >
          <wd-icon name="file" size="24rpx" color="#1677ff" />
          <text class="max-w-360rpx truncate text-22rpx text-[#666]">{{ getFileNameFromUrl(url) || '附件' }}</text>
          <wd-icon v-if="!disabled && !streaming" name="close" size="24rpx" color="#999" @click="handleRemoveAttachment(index)" />
        </view>
      </view>
      <wd-textarea
        v-model="prompt"
        placeholder="输入消息"
        :disabled="disabled"
        :maxlength="-1"
        auto-height
        compact
        custom-style="--wot-textarea-inner-min-height: 48rpx; --wot-textarea-inner-font-size: 28rpx; --wot-textarea-inner-line-height: 42rpx;"
      />
      <view class="mt-14rpx flex items-center gap-12rpx">
        <view class="min-w-0 flex flex-1 flex-wrap items-center gap-12rpx">
          <!-- 远端 A2A 的 Agent：由对方运行，没有本地模型可选 -->
          <view v-if="remote" class="rounded-full bg-[#f6ffed] px-18rpx py-10rpx text-23rpx text-[#52c41a]">
            远端 A2A 智能体
          </view>
          <!-- 会话模型：为空时使用 Agent 的默认模型 -->
          <view
            v-else
            class="max-w-260rpx truncate rounded-full bg-[#f5f5f5] px-18rpx py-10rpx text-23rpx"
            :class="disabled || streaming ? 'text-[#bbb]' : 'text-[#666]'"
            @click="openModelSheet"
          >
            {{ modelName }}
          </view>
          <!-- 思考档位：模型配置了思考时可选 -->
          <view
            v-if="reasoningLevels.length > 0"
            class="rounded-full px-18rpx py-10rpx text-23rpx"
            :class="reasoningLevel !== 'off' ? 'bg-[#e6f4ff] text-[#1677ff]' : 'bg-[#f5f5f5] text-[#666]'"
            @click="openReasoningSheet"
          >
            思考 · {{ getReasoningLevelLabel(reasoningLevel) }}
          </view>
          <!-- 联网搜索：Agent 开启时才可用 -->
          <view
            v-if="webSearchEnabled"
            class="flex items-center gap-6rpx rounded-full px-18rpx py-10rpx text-23rpx"
            :class="webSearch ? 'bg-[#e6f4ff] text-[#1677ff]' : 'bg-[#f5f5f5] text-[#666]'"
            @click="webSearch = !webSearch"
          >
            <wd-icon name="compass" size="24rpx" />
            <text>智能搜索</text>
          </view>
        </view>
        <!-- 附件 -->
        <view
          v-if="!remote"
          class="relative h-60rpx w-60rpx flex shrink-0 items-center justify-center rounded-full bg-[#f5f5f5]"
          @click="openAttachment"
        >
          <wd-icon name="link" size="30rpx" :color="disabled || streaming ? '#bbb' : '#666'" />
          <view
            v-if="attachmentUrls.length"
            class="absolute min-w-28rpx rounded-full bg-[#f5222d] px-6rpx text-center text-18rpx text-white leading-28rpx -right-6rpx -top-6rpx"
          >
            {{ attachmentUrls.length }}
          </view>
        </view>
        <!-- 发送 / 停止 -->
        <view
          v-if="streaming"
          class="h-68rpx w-68rpx flex shrink-0 items-center justify-center rounded-full bg-[#1677ff]"
          @click="emit('stop')"
        >
          <wd-loading v-if="stopRequested" size="32rpx" color="#fff" />
          <view v-else class="h-22rpx w-22rpx rounded-4rpx bg-white" />
        </view>
        <view
          v-else
          class="h-68rpx w-68rpx flex shrink-0 items-center justify-center rounded-full"
          :class="canSend ? 'bg-[#1677ff]' : 'bg-[#d9d9d9]'"
          @click="handleSubmit"
        >
          <wd-icon name="arrow-up" size="34rpx" color="#fff" />
        </view>
      </view>
    </view>

    <!-- 附件上传 -->
    <wd-popup
      v-model="attachmentVisible"
      position="bottom"
      root-portal
      custom-style="border-radius: 24rpx 24rpx 0 0;"
    >
      <view class="bg-white px-28rpx pb-[calc(32rpx+env(safe-area-inset-bottom))] pt-24rpx">
        <view class="mb-24rpx flex items-center justify-between">
          <view>
            <view class="text-31rpx text-[#333] font-semibold">
              添加附件
            </view>
            <view class="mt-6rpx text-22rpx text-[#999]">
              最多 {{ ATTACHMENT_LIMIT }} 个，单个不超过 {{ ATTACHMENT_MAX_SIZE }}MB；上传完成后再关闭
            </view>
          </view>
          <wd-icon name="close" size="36rpx" color="#666" @click="attachmentVisible = false" />
        </view>
        <yd-upload-file
          v-model="attachmentUrls"
          :max-number="ATTACHMENT_LIMIT"
          :max-size="ATTACHMENT_MAX_SIZE"
          :accept="ATTACHMENT_FILE_TYPES"
          :show-description="false"
        />
      </view>
    </wd-popup>

    <!-- 会话模型选择 -->
    <wd-action-sheet
      v-model="modelSheetVisible"
      :actions="modelActions"
      title="会话模型"
      root-portal
      @select="handleModelSelect"
    />
    <!-- 思考档位选择 -->
    <wd-action-sheet
      v-model="reasoningSheetVisible"
      :actions="reasoningActions"
      title="思考档位"
      root-portal
      @select="handleReasoningSelect"
    />
  </view>
</template>

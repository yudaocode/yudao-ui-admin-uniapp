<template>
  <!-- 我的长期记忆 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    custom-style="border-radius: 24rpx 24rpx 0 0;"
  >
    <view class="bg-white px-28rpx pb-[calc(24rpx+env(safe-area-inset-bottom))] pt-24rpx">
      <view class="mb-16rpx flex items-center justify-between">
        <text class="text-31rpx text-[#333] font-semibold">长期记忆</text>
        <wd-icon name="close" size="36rpx" color="#666" @click="visible = false" />
      </view>
      <view class="mb-16rpx rounded-12rpx bg-[#e6f4ff] px-20rpx py-16rpx text-24rpx text-[#1677ff] leading-38rpx">
        长期记忆由历史对话定期归档生成，对话时会作为背景信息提供给 Agent。你可以修改或清空。
      </view>
      <view v-if="loading" class="py-80rpx text-center">
        <wd-loading />
      </view>
      <template v-else>
        <view class="rounded-12rpx bg-[#f7f8fa] p-8rpx">
          <wd-textarea
            v-model="content"
            :maxlength="MEMORY_MAX_LENGTH"
            show-word-limit
            placeholder="暂无长期记忆，可直接填写，例如：## 用户画像&#10;- 后端工程师"
            custom-style="--wot-textarea-inner-min-height: 480rpx;"
          />
        </view>
        <view v-if="memory?.updateTime" class="mt-12rpx text-22rpx text-[#999]">
          最近更新：{{ formatDateTime(memory.updateTime) }}
        </view>
      </template>
      <view class="mt-24rpx flex gap-24rpx">
        <wd-button class="flex-1" type="danger" variant="plain" :disabled="loading || !memory" @click="handleClear">
          清空
        </wd-button>
        <wd-button class="flex-1" type="primary" :loading="saving" :disabled="loading" @click="handleSave">
          保存
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { Memory } from '@/api/ai/memory'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'
import { clearMemoryMy, getMemoryMy, updateMemoryMy } from '@/api/ai/memory'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  agentId?: number // Agent 编号
}>()

const MEMORY_MAX_LENGTH = 2000 // 记忆正文长度上限，与后端 @Size 一致

const toast = useToast()
const dialog = useDialog()
const visible = ref(false) // 是否显示
const loading = ref(false) // 加载中
const saving = ref(false) // 保存中
const memory = ref<Memory>() // 长期记忆
const content = ref('') // 编辑中的正文

/** 打开弹窗 */
async function open() {
  if (!props.agentId) {
    return
  }
  visible.value = true
  await getMemory()
}

/** 加载长期记忆 */
async function getMemory() {
  loading.value = true
  try {
    memory.value = (await getMemoryMy(props.agentId!)) || undefined
    content.value = memory.value?.content || ''
  } finally {
    loading.value = false
  }
}

/** 保存 */
async function handleSave() {
  if (!content.value.trim()) {
    toast.warning('记忆正文不能为空；如需删除，请使用“清空”')
    return
  }
  if (content.value.trim().length > MEMORY_MAX_LENGTH) {
    toast.warning(`记忆正文不能超过 ${MEMORY_MAX_LENGTH} 个字符，请精简后再保存`)
    return
  }
  saving.value = true
  try {
    await updateMemoryMy({ agentId: props.agentId!, content: content.value })
    toast.success('保存成功')
    await getMemory()
  } finally {
    saving.value = false
  }
}

/** 清空：已有对话不会再被归档 */
async function handleClear() {
  try {
    await dialog.confirm({ title: '提示', msg: '清空后，已有对话不会再被归档为记忆，确认清空？' })
  } catch {
    return
  }
  await clearMemoryMy(props.agentId!)
  toast.success('已清空')
  await getMemory()
}

defineExpose({ open })
</script>

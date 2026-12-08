<template>
  <!-- 选择 Agent：新会话发出首条消息后，会话固定使用该 Agent -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    custom-style="border-radius: 24rpx 24rpx 0 0;"
  >
    <view class="h-[70vh] flex flex-col overflow-hidden bg-white">
      <view class="shrink-0 px-28rpx pb-12rpx pt-24rpx">
        <view class="flex items-center justify-between">
          <text class="text-31rpx text-[#333] font-semibold">选择 Agent</text>
          <wd-icon name="close" size="36rpx" color="#666" @click="visible = false" />
        </view>
        <view class="mt-6rpx text-22rpx text-[#999]">
          发出首条消息后，会话固定使用该 Agent
        </view>
        <view class="mt-16rpx">
          <wd-search v-model="keyword" placeholder="搜索 Agent" hide-cancel />
        </view>
      </view>
      <scroll-view scroll-y class="min-h-0 flex-1">
        <view class="px-20rpx pb-[calc(24rpx+env(safe-area-inset-bottom))]">
          <view
            v-for="item in filteredList"
            :key="item.id"
            class="mb-8rpx flex items-center gap-20rpx rounded-20rpx px-20rpx py-18rpx"
            :class="item.id === activeId ? 'bg-[#e6f4ff]' : ''"
            @click="handleSelect(item)"
          >
            <AgentAvatar :avatar="item.avatar" size="72rpx" />
            <view class="min-w-0 flex-1">
              <view class="truncate text-28rpx text-[#333] font-medium">
                {{ item.name }}
              </view>
              <view v-if="item.description" class="mt-4rpx truncate text-22rpx text-[#999]">
                {{ item.description }}
              </view>
            </view>
            <wd-icon v-if="item.id === activeId" name="check" size="32rpx" color="#1677ff" />
          </view>
          <view v-if="filteredList.length === 0" class="py-80rpx text-center text-26rpx text-[#999]">
            没有匹配的 Agent
          </view>
        </view>
      </scroll-view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai1/agent'
import { computed, ref } from 'vue'
import AgentAvatar from '../components/agent-avatar.vue'

const props = defineProps<{
  agentList: AiAgentRespVO[] // 可用的 Agent
  activeId?: number // 当前选中的 Agent 编号
}>()

const emit = defineEmits<{
  select: [agentId: number] // 选中 Agent
}>()

const visible = defineModel<boolean>({ default: false }) // 弹窗显示状态
const keyword = ref('') // 搜索关键字
const filteredList = computed(() => { // 按名称、描述过滤
  const value = keyword.value.trim().toLowerCase()
  if (!value) {
    return props.agentList
  }
  return props.agentList.filter(item => `${item.name}${item.description || ''}`.toLowerCase().includes(value))
})

/** 选中 Agent */
function handleSelect(item: AiAgentRespVO) {
  visible.value = false
  if (item.id) {
    emit('select', item.id)
  }
}
</script>

<script lang="ts" setup>
import type { SessionMessageTodo } from '@/api/ai/session/message'

import { computed } from 'vue'

import { AiSessionMessageTodoStatusEnum } from '@/utils/constants'

const props = defineProps<{
  todos: SessionMessageTodo[] // 任务清单
}>()

const completedCount = computed(() => props.todos.filter(todo => todo.status === AiSessionMessageTodoStatusEnum.COMPLETED).length)

/** 状态图标 */
function getIcon(status: string) {
  switch (status) {
    case AiSessionMessageTodoStatusEnum.COMPLETED:
      return 'check-circle'
    case AiSessionMessageTodoStatusEnum.IN_PROGRESS:
      return 'play-circle'
    default:
      return 'minus-circle'
  }
}

/** 状态颜色：已完成弱化，进行中高亮 */
function getColor(status: string) {
  switch (status) {
    case AiSessionMessageTodoStatusEnum.COMPLETED:
      return '#bbb'
    case AiSessionMessageTodoStatusEnum.IN_PROGRESS:
      return '#1677ff'
    default:
      return '#666'
  }
}
</script>

<template>
  <!-- 任务进度：本条回复里最新一份 todo_write 清单 -->
  <view class="my-8rpx border border-[#eee] rounded-16rpx border-solid bg-[#fafafa] px-24rpx py-18rpx">
    <view class="mb-8rpx flex items-center gap-8rpx text-24rpx text-[#999]">
      <wd-icon name="list" size="24rpx" color="#999" />
      <text>任务</text>
      <text>{{ completedCount }}/{{ todos.length }}</text>
    </view>
    <view
      v-for="(todo, index) in todos"
      :key="index"
      class="flex items-start gap-10rpx py-4rpx text-24rpx leading-40rpx"
      :style="{ color: getColor(todo.status) }"
    >
      <view class="h-40rpx flex shrink-0 items-center">
        <wd-icon :name="getIcon(todo.status)" size="24rpx" :color="getColor(todo.status)" />
      </view>
      <text
        class="min-w-0 flex-1 break-all"
        :class="{ 'line-through': todo.status === AiSessionMessageTodoStatusEnum.COMPLETED }"
      >
        {{ todo.status === AiSessionMessageTodoStatusEnum.IN_PROGRESS && todo.activeForm ? todo.activeForm : todo.content }}
      </text>
    </view>
  </view>
</template>

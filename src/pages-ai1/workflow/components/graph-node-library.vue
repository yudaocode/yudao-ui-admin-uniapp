<script lang="ts" setup>
import { computed } from 'vue'

import { getNodeTypeTitle, WORKFLOW_NODE_DESCRIPTIONS, WORKFLOW_NODE_GROUPS } from '@/pages-ai1/workflow/utils'
import { AiWorkflowNodeTypeEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue: boolean
  title?: string // 弹层标题
  extraTypes?: string[] // 额外可添加的节点：缺失的开始、结束节点
  excludeTypes?: string[] // 不可添加的节点，如循环体内不能再放循环
}>(), {
  title: '添加节点',
  extraTypes: () => [],
  excludeTypes: () => [],
})
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'select': [type: string]
}>()

const visible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
})
const groups = computed(() => {
  const result = WORKFLOW_NODE_GROUPS
    .map(group => ({ ...group, types: group.types.filter(type => !props.excludeTypes.includes(type)) }))
    .filter(group => group.types.length > 0)
  if (props.extraTypes.length > 0) {
    result.unshift({ key: 'fixed', label: '开始 / 结束', types: props.extraTypes })
  }
  return result
}) // 按分组展示的节点

/** 节点图标 */
function getNodeIcon(type: string) {
  if (type === AiWorkflowNodeTypeEnum.START) {
    return 'play-circle'
  }
  if (type === AiWorkflowNodeTypeEnum.END) {
    return 'check-circle'
  }
  return 'apps'
}

/** 选择节点 */
function handleSelect(type: string) {
  visible.value = false
  emit('select', type)
}
</script>

<template>
  <!-- 节点库：按基础、AI、逻辑、集成、多模态分组 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="border-radius: 32rpx 32rpx 0 0; max-height: 80vh;"
  >
    <view class="px-24rpx pb-24rpx pt-24rpx">
      <view class="mb-16rpx flex items-center justify-between gap-16rpx">
        <text class="min-w-0 flex-1 truncate text-32rpx text-[#222] font-semibold">{{ title }}</text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>
      <scroll-view scroll-y class="max-h-[66vh]">
        <view v-for="group in groups" :key="group.key" class="mb-16rpx">
          <view class="mb-8rpx text-24rpx text-[#999]">
            {{ group.label }}
          </view>
          <view
            v-for="type in group.types"
            :key="type"
            class="mb-12rpx flex items-center gap-16rpx rounded-12rpx bg-[#f7f8fa] p-20rpx"
            @click="handleSelect(type)"
          >
            <wd-icon :name="getNodeIcon(type)" size="40rpx" color="#1677ff" />
            <view class="min-w-0 flex-1">
              <view class="text-28rpx text-[#333] font-semibold">
                {{ getNodeTypeTitle(type) }}
              </view>
              <view class="mt-4rpx text-22rpx text-[#999] leading-32rpx">
                {{ WORKFLOW_NODE_DESCRIPTIONS[type] }}
              </view>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>
  </wd-popup>
</template>

<template>
  <!-- 标签选项：单选 -->
  <view class="flex flex-wrap gap-16rpx">
    <view
      v-for="tag in tags"
      :key="tag.value"
      class="border-2rpx rounded-8rpx border-solid px-20rpx py-8rpx text-24rpx"
      :class="modelValue === tag.value ? 'border-[#1677ff] bg-[#e8f3ff] text-[#1677ff]' : 'border-[#eee] bg-[#f5f5f5] text-[#555]'"
      @click="emit('update:modelValue', tag.value)"
    >
      {{ tag.label }}
    </view>
  </view>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
  tags?: { label: string, value: any }[] // 选项
  modelValue?: any // 当前值
}>(), {
  tags: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: any]
}>()
</script>

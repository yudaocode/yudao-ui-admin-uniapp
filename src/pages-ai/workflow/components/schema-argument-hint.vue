<script lang="ts" setup>
defineProps<{
  schemaArguments: Array<{ name: string, type?: string, description?: string, required: boolean }> // 工具入参：名称、类型、说明、是否必填
}>()
</script>

<template>
  <!-- 入参结构：来自工具的入参 JSON Schema -->
  <view v-if="schemaArguments.length > 0" class="mt-12rpx rounded-12rpx bg-white px-24rpx py-16rpx text-22rpx text-[#999] leading-34rpx">
    <view class="mb-4rpx text-[#666]">
      工具入参（* 为必填）
    </view>
    <view v-for="item in schemaArguments" :key="item.name" class="break-all">
      <text :class="item.required ? 'text-[#f5222d]' : 'text-[#333]'">{{ item.required ? '*' : '' }}{{ item.name }}</text>
      <text v-if="item.type">（{{ item.type }}）</text>
      <text v-if="item.description">：{{ item.description }}</text>
    </view>
  </view>
</template>

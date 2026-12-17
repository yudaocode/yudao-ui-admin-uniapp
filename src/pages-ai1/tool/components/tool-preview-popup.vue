<script lang="ts" setup>
import type { AiToolRespVO } from '@/api/ai1/tool'

import { DICT_TYPE } from '@/utils/constants'
import { formatJson } from '@/utils/format'

defineProps<{
  tool?: AiToolRespVO // 预览的工具：市场不含脚本代码，控制台含脚本代码
}>()

const visible = defineModel<boolean>({ default: false })
</script>

<template>
  <!-- 工具只读预览：市场与控制台共用，不触发试运行 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="max-height: 85vh; border-radius: 32rpx 32rpx 0 0;"
  >
    <view class="px-24rpx pb-28rpx pt-24rpx">
      <view class="mb-20rpx flex items-center justify-between gap-16rpx">
        <text class="min-w-0 flex-1 truncate text-32rpx text-[#222] font-semibold">
          {{ tool?.name || '工具预览' }}
        </text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>
      <scroll-view v-if="tool" scroll-y class="max-h-[70vh]">
        <wd-cell-group border>
          <wd-cell title="工具标识" :value="tool.code" />
          <wd-cell title="脚本类型">
            <dict-tag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="tool.type" />
          </wd-cell>
          <wd-cell title="分类" :value="tool.category" />
          <wd-cell title="版本" :value="tool.version" />
          <wd-cell title="调用前确认" :value="tool.needConfirm ? '需确认' : '直接调用'" />
          <wd-cell title="状态">
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="tool.status" />
          </wd-cell>
          <wd-cell v-if="tool.beanName" title="Bean 名称" :value="tool.beanName" />
        </wd-cell-group>
        <view class="mt-24rpx">
          <view class="mb-8rpx text-26rpx text-[#333] font-semibold">
            描述
          </view>
          <view class="whitespace-pre-wrap break-all text-24rpx text-[#666] leading-38rpx">
            {{ tool.description }}
          </view>
        </view>
        <view class="mt-24rpx">
          <view class="mb-8rpx text-26rpx text-[#333] font-semibold">
            入参 Schema
          </view>
          <view class="whitespace-pre-wrap break-all rounded-8rpx bg-[#f5f5f5] p-20rpx text-22rpx text-[#666] leading-34rpx font-mono">
            {{ formatJson(tool.inputSchema) }}
          </view>
        </view>
        <view class="mt-24rpx">
          <view class="mb-8rpx text-26rpx text-[#333] font-semibold">
            出参 Schema
          </view>
          <view class="whitespace-pre-wrap break-all rounded-8rpx bg-[#f5f5f5] p-20rpx text-22rpx text-[#666] leading-34rpx font-mono">
            {{ formatJson(tool.outputSchema) }}
          </view>
        </view>
        <view v-if="tool.scriptCode" class="mt-24rpx">
          <view class="mb-8rpx text-26rpx text-[#333] font-semibold">
            脚本代码
          </view>
          <view class="whitespace-pre-wrap break-all rounded-8rpx bg-[#f5f5f5] p-20rpx text-22rpx text-[#666] leading-34rpx font-mono">
            {{ tool.scriptCode }}
          </view>
        </view>
      </scroll-view>
    </view>
  </wd-popup>
</template>

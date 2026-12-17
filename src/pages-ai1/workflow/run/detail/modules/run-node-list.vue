<script lang="ts" setup>
import type { WorkflowRunNodeRow } from './run-node'

import { getNodeTypeTitle } from '@/pages-ai1/workflow/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'

import { getRunNodeStatusColor } from './run-node'

defineProps<{
  rows: WorkflowRunNodeRow[] // 节点行
  active?: boolean // 运行未结束：没有运行记录的节点显示未开始，否则显示未执行
  selectedKey?: string // 选中的行编号
}>()

const emit = defineEmits<{
  select: [row: WorkflowRunNodeRow] // 查看节点输入输出
}>()
</script>

<template>
  <view>
    <view v-if="rows.length === 0" class="rounded-12rpx bg-white py-48rpx text-center text-26rpx text-[#999]">
      暂无节点
    </view>
    <view
      v-for="row in rows"
      :key="row.rowKey"
      class="mb-16rpx rounded-12rpx bg-white p-24rpx"
      :class="row.rowKey === selectedKey ? 'shadow-md' : 'shadow-sm'"
      :style="{ marginLeft: `${row.depth * 32}rpx`, borderLeft: `8rpx solid ${getRunNodeStatusColor(row.status)}` }"
      @click="emit('select', row)"
    >
      <view class="flex items-center gap-12rpx">
        <wd-tag type="primary" variant="light">
          {{ getNodeTypeTitle(row.nodeType) }}
        </wd-tag>
        <text class="min-w-0 flex-1 truncate text-28rpx text-[#222] font-semibold">{{ row.label }}</text>
        <dict-tag v-if="row.status !== undefined" :type="DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS" :value="row.status" />
        <wd-tag v-else type="default" variant="light">
          {{ active ? '未开始' : '未执行' }}
        </wd-tag>
      </view>
      <view class="mt-8rpx flex items-center justify-between gap-16rpx text-22rpx text-[#999]">
        <view class="min-w-0 flex flex-1 items-center gap-12rpx">
          <text class="truncate">{{ row.nodeKey }}</text>
          <text v-if="row.iterationIndex !== undefined && row.iterationIndex >= 0" class="text-[#faad14]">
            第 {{ row.iterationIndex + 1 }} 轮
          </text>
        </view>
        <text>{{ formatMsDuration(row.duration) }}</text>
        <text v-if="row.retryCount" class="text-[#faad14]">重试 {{ row.retryCount }} 次</text>
      </view>
      <view v-if="row.errorMessage" class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#f5222d]">
        {{ row.errorMessage }}
      </view>
    </view>
  </view>
</template>

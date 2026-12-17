<script lang="ts" setup>
import type { WorkflowGraphNode } from '@/pages-ai1/workflow/utils'

import { computed, inject } from 'vue'

import { WORKFLOW_GRAPH_EDITOR_KEY, WORKFLOW_REF_PLACEHOLDER } from '@/pages-ai1/workflow/utils'

const props = withDefaults(defineProps<{
  node: WorkflowGraphNode // 当前节点
  dataKey: string // 列表所在的 data.config 字段：开始节点 parameters、结束节点 outputs、MCP/工具入参 arguments
  mode: 'start' | 'output' | 'argument' // 开始节点参数（参数名、必填）/ 输出（名称、值）/ 入参（入参名、值）
  title: string
  emptyText?: string
}>(), {
  emptyText: '暂无参数',
})
const emit = defineEmits<{
  pickRef: [index: number] // 为第 index 项的值插入引用
}>()

const NAME_TITLES = { start: '参数名', output: '输出名', argument: '入参名' } // 名称字段的标题

const editor = inject(WORKFLOW_GRAPH_EDITOR_KEY)
const rows = computed(() => {
  const list = props.node.data?.config?.[props.dataKey]
  return Array.isArray(list) ? list : []
})

/** 添加一项：只带后端需要的字段 */
function handleAdd() {
  editor?.addItem(props.node.id, props.dataKey, props.mode === 'start' ? { name: '', required: false } : { name: '', value: '' })
}

/** 修改列表项的字段 */
function setItem(index: number, field: string, value: unknown) {
  editor?.setItem(props.node.id, props.dataKey, index, field, value)
}
</script>

<template>
  <view class="mt-24rpx">
    <view class="mb-12rpx flex items-center justify-between px-8rpx">
      <text class="text-28rpx text-[#333] font-semibold">{{ title }}</text>
      <wd-button size="small" variant="plain" @click="handleAdd">
        添加
      </wd-button>
    </view>
    <view v-if="rows.length === 0" class="rounded-12rpx bg-[#f7f8fa] py-24rpx text-center text-24rpx text-[#999]">
      {{ emptyText }}
    </view>
    <view v-for="(row, index) in rows" :key="index" class="mb-16rpx overflow-hidden rounded-12rpx bg-[#f7f8fa]">
      <wd-cell-group>
        <wd-form-item :title="NAME_TITLES[mode]" title-width="170rpx">
          <wd-input
            :model-value="row?.name ?? ''"
            :placeholder="mode === 'start' ? '字母、数字、下划线、中划线' : `请输入${NAME_TITLES[mode]}`"
            @update:model-value="value => setItem(index, 'name', value)"
          />
        </wd-form-item>
        <wd-form-item v-if="mode === 'start'" title="必填" title-width="170rpx" center>
          <wd-switch :model-value="row?.required === true" @update:model-value="value => setItem(index, 'required', value)" />
        </wd-form-item>
        <wd-form-item v-else title="值" title-width="170rpx">
          <wd-textarea
            :model-value="row?.value ?? ''"
            :placeholder="WORKFLOW_REF_PLACEHOLDER"
            auto-height
            @update:model-value="value => setItem(index, 'value', value)"
          />
        </wd-form-item>
      </wd-cell-group>
      <view class="flex justify-end gap-16rpx px-24rpx py-12rpx">
        <wd-button v-if="mode !== 'start'" size="small" variant="plain" @click="emit('pickRef', index)">
          插入引用
        </wd-button>
        <wd-button size="small" type="danger" variant="plain" @click="editor?.removeItem(node.id, dataKey, index)">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

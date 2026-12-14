<script lang="ts" setup>
import type { WorkflowGraphNode, WorkflowGraphParam, WorkflowRefOption } from '@/pages-ai1/workflow/utils'

import { computed, inject } from 'vue'

import { flattenGraphParams, WORKFLOW_DATA_TYPES, WORKFLOW_GRAPH_EDITOR_KEY, WORKFLOW_REF_TYPES } from '@/pages-ai1/workflow/utils'

const props = withDefaults(defineProps<{
  node: WorkflowGraphNode // 当前节点
  dataKey: string // 参数列表所在的 data 字段，如 parameters、outputDefs、headers
  mode: 'start' | 'input' | 'output' // 开始节点参数 / 输入参数 / 输出参数
  title: string
  emptyText?: string
  refOptions?: WorkflowRefOption[] // 可引用的上游输出
}>(), {
  emptyText: '暂无参数',
  refOptions: () => [],
})

const editor = inject(WORKFLOW_GRAPH_EDITOR_KEY)
const rows = computed(() =>
  props.mode === 'output'
    ? flattenGraphParams(props.node.data?.[props.dataKey])
    : ((props.node.data?.[props.dataKey] || []) as WorkflowGraphParam[]).map((param, index) => ({ param, path: [index], depth: 0 })),
) // 输出参数展开子参数，其余只展示一层

/** 修改参数字段 */
function setParam(path: number[], field: string, value: unknown) {
  editor?.setParam(props.node.id, props.dataKey, path, field, value)
}

/** 引用候选；当前引用不在上游时保留展示 */
function getRefColumns(current?: string) {
  if (!current || props.refOptions.some(item => item.value === current)) {
    return props.refOptions
  }
  return [{ label: `${current}（不在上游）`, value: current }, ...props.refOptions]
}
</script>

<template>
  <view class="mt-24rpx">
    <view class="mb-12rpx flex items-center justify-between px-8rpx">
      <text class="text-28rpx text-[#333] font-semibold">{{ title }}</text>
      <wd-button size="small" variant="plain" @click="editor?.addParam(node.id, dataKey)">
        添加
      </wd-button>
    </view>
    <view v-if="rows.length === 0" class="rounded-12rpx bg-[#f7f8fa] py-24rpx text-center text-24rpx text-[#999]">
      {{ emptyText }}
    </view>
    <view
      v-for="row in rows"
      :key="row.param.id || row.path.join('-')"
      class="mb-16rpx overflow-hidden rounded-12rpx bg-[#f7f8fa]"
      :style="{ marginLeft: `${row.depth * 32}rpx` }"
    >
      <wd-cell-group>
        <wd-form-item title="参数名" title-width="170rpx">
          <wd-input
            :model-value="row.param.name ?? ''"
            :disabled="row.param.nameDisabled === true"
            placeholder="请输入参数名"
            @update:model-value="value => setParam(row.path, 'name', value)"
          />
        </wd-form-item>

        <!-- 开始节点：参数类型、必填、默认值、描述 -->
        <template v-if="mode === 'start'">
          <yd-form-picker
            :model-value="row.param.dataType || 'String'"
            label="参数类型"
            label-width="170rpx"
            :columns="WORKFLOW_DATA_TYPES"
            @update:model-value="value => setParam(row.path, 'dataType', value)"
          />
          <wd-form-item title="必填" title-width="170rpx" center>
            <wd-switch :model-value="row.param.required === true" @update:model-value="value => setParam(row.path, 'required', value)" />
          </wd-form-item>
          <wd-form-item title="默认值" title-width="170rpx">
            <wd-input :model-value="row.param.defaultValue ?? ''" placeholder="选填" @update:model-value="value => setParam(row.path, 'defaultValue', value)" />
          </wd-form-item>
          <wd-form-item title="参数描述" title-width="170rpx">
            <wd-input :model-value="row.param.description ?? ''" placeholder="选填" @update:model-value="value => setParam(row.path, 'description', value)" />
          </wd-form-item>
        </template>

        <!-- 输入参数：引用上游输出或固定值 -->
        <template v-else-if="mode === 'input'">
          <yd-form-picker
            :model-value="row.param.refType || 'ref'"
            label="数据来源"
            label-width="170rpx"
            :columns="WORKFLOW_REF_TYPES"
            @update:model-value="value => setParam(row.path, 'refType', value)"
          />
          <wd-form-item v-if="row.param.refType === 'input'" title="固定值" title-width="170rpx">
            <wd-input :model-value="row.param.value ?? ''" placeholder="请输入参数值" @update:model-value="value => setParam(row.path, 'value', value)" />
          </wd-form-item>
          <yd-form-picker
            v-else
            :model-value="row.param.ref"
            label="引用"
            label-width="170rpx"
            :columns="getRefColumns(row.param.ref)"
            filterable
            :placeholder="refOptions.length ? '请选择上游输出' : '暂无上游输出，请先连线'"
            @update:model-value="value => setParam(row.path, 'ref', value)"
          />
          <wd-form-item title="默认值" title-width="170rpx">
            <wd-input :model-value="row.param.defaultValue ?? ''" placeholder="选填" @update:model-value="value => setParam(row.path, 'defaultValue', value)" />
          </wd-form-item>
          <wd-form-item title="参数描述" title-width="170rpx">
            <wd-input :model-value="row.param.description ?? ''" placeholder="选填" @update:model-value="value => setParam(row.path, 'description', value)" />
          </wd-form-item>
        </template>

        <!-- 输出参数：名称与类型，Object/Array 可追加子参数 -->
        <template v-else>
          <yd-form-picker
            :model-value="row.param.dataType || 'String'"
            label="参数类型"
            label-width="170rpx"
            :columns="WORKFLOW_DATA_TYPES"
            :disabled="row.param.dataTypeDisabled === true"
            @update:model-value="value => setParam(row.path, 'dataType', value)"
          />
        </template>
      </wd-cell-group>
      <view class="flex justify-end gap-16rpx px-24rpx py-12rpx">
        <wd-button
          v-if="mode === 'output' && ['Object', 'Array'].includes(row.param.dataType || '') && row.param.addChildDisabled !== true"
          size="small"
          variant="plain"
          @click="editor?.addParam(node.id, dataKey, row.path)"
        >
          添加子参数
        </wd-button>
        <wd-button
          v-if="row.param.deleteDisabled !== true"
          size="small"
          type="danger"
          variant="plain"
          @click="editor?.removeParam(node.id, dataKey, row.path)"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

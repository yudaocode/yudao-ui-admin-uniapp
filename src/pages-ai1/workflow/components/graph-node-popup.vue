<script lang="ts" setup>
import type { AiModelRespVO } from '@/api/ai1/model/model'
import type { WorkflowGraphNode, WorkflowRefOption } from '@/pages-ai1/workflow/utils'

import { computed, inject, ref, watch } from 'vue'

import {
  getNodeTypeTitle,
  WORKFLOW_CODE_ENGINES,
  WORKFLOW_GRAPH_EDITOR_KEY,
  WORKFLOW_HTTP_BODY_TYPES,
  WORKFLOW_HTTP_METHODS,
} from '@/pages-ai1/workflow/utils'
import { toFiniteNumber } from '@/utils/number'

import GraphParamList from './graph-param-list.vue'

const props = withDefaults(defineProps<{
  modelValue: boolean
  node?: WorkflowGraphNode // 编辑中的节点
  refOptions?: WorkflowRefOption[] // 可引用的上游输出
  models?: AiModelRespVO[] // 对话模型
}>(), {
  refOptions: () => [],
  models: () => [],
})
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const editor = inject(WORKFLOW_GRAPH_EDITOR_KEY)
const visible = ref(false)
const modelColumns = computed(() => {
  const columns = props.models.map(model => ({ label: model.name || String(model.id), value: model.id }))
  const llmId = props.node?.data?.llmId
  if (llmId != null && !columns.some(item => item.value === llmId)) {
    columns.unshift({ label: `模型 #${llmId}（不在可用列表）`, value: llmId })
  }
  return columns
}) // 模型选项；已选模型不在列表时保留编号

/** 修改节点字段 */
function setData(key: string, value: unknown) {
  if (props.node) {
    editor?.setData(props.node.id, key, value)
  }
}

/** 同步弹层状态 */
watch(() => props.modelValue, (value) => {
  visible.value = value
}, { immediate: true })

watch(visible, (value) => {
  if (!value) {
    emit('update:modelValue', false)
  }
})
</script>

<template>
  <!-- 节点编辑：只写入用户修改的字段 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="border-radius: 32rpx 32rpx 0 0; max-height: 86vh; overflow-y: auto;"
    @close="emit('update:modelValue', false)"
  >
    <view v-if="node" class="px-24rpx pb-32rpx pt-24rpx">
      <view class="mb-20rpx flex items-center justify-between">
        <view class="min-w-0 flex-1">
          <view class="truncate text-32rpx text-[#222] font-semibold">
            {{ node.data?.title || getNodeTypeTitle(node.type) }}
          </view>
          <view class="mt-4rpx text-22rpx text-[#999]">
            {{ getNodeTypeTitle(node.type) }} · {{ node.id }}
          </view>
        </view>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>

      <!-- 基础信息 -->
      <view class="overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <wd-form-item title="节点名称" title-width="170rpx">
            <wd-input :model-value="node.data?.title ?? ''" placeholder="请输入节点名称" @update:model-value="value => setData('title', value)" />
          </wd-form-item>
          <wd-form-item title="节点描述" title-width="170rpx">
            <wd-input :model-value="node.data?.description ?? ''" placeholder="选填" @update:model-value="value => setData('description', value)" />
          </wd-form-item>
        </wd-cell-group>
      </view>

      <!-- 大模型 -->
      <template v-if="node.type === 'llmNode'">
        <view class="mt-24rpx overflow-hidden rounded-12rpx">
          <wd-cell-group border>
            <yd-form-picker
              :model-value="node.data?.llmId"
              label="模型"
              label-width="170rpx"
              :columns="modelColumns"
              filterable
              placeholder="请选择对话模型"
              @update:model-value="value => setData('llmId', value)"
            />
            <wd-form-item title="Temperature" title-width="170rpx">
              <wd-input-number :model-value="node.data?.temperature ?? ''" allow-null :min="0" :max="1" :step="0.1" :precision="1" placeholder="默认 0.5" @update:model-value="value => setData('temperature', toFiniteNumber(value))" />
            </wd-form-item>
            <wd-form-item title="Top P" title-width="170rpx">
              <wd-input-number :model-value="node.data?.topP ?? ''" allow-null :min="0" :max="1" :step="0.1" :precision="1" placeholder="默认 0.9" @update:model-value="value => setData('topP', toFiniteNumber(value))" />
            </wd-form-item>
            <wd-form-item title="Top K" title-width="170rpx">
              <wd-input-number :model-value="node.data?.topK ?? ''" allow-null :min="0" :max="100" :step="1" :precision="0" placeholder="默认 50" @update:model-value="value => setData('topK', toFiniteNumber(value))" />
            </wd-form-item>
            <wd-form-item title="系统提示词" title-width="170rpx">
              <wd-textarea :model-value="node.data?.systemPrompt ?? ''" placeholder="请输入系统提示词" auto-height @update:model-value="value => setData('systemPrompt', value)" />
            </wd-form-item>
            <wd-form-item title="用户提示词" title-width="170rpx">
              <wd-textarea :model-value="node.data?.userPrompt ?? ''" placeholder="可用 ${参数名} 引用输入参数" auto-height @update:model-value="value => setData('userPrompt', value)" />
            </wd-form-item>
          </wd-cell-group>
        </view>
      </template>

      <!-- 知识库：PC 端知识库选项为空，保留已有值只读展示 -->
      <view v-if="node.type === 'knowledgeNode'" class="mt-24rpx overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <wd-cell title="知识库" title-width="170rpx" :value="node.data?.knowledgeId ?? '未选择'" />
        </wd-cell-group>
        <view class="mt-8rpx px-8rpx text-22rpx text-[#999]">
          PC 端 Tinyflow 当前未提供知识库选项，移动端同样只展示已有值
        </view>
      </view>

      <!-- 动态代码 -->
      <view v-if="node.type === 'codeNode'" class="mt-24rpx overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <yd-form-picker
            :model-value="node.data?.engine || 'qlexpress'"
            label="执行引擎"
            label-width="170rpx"
            :columns="WORKFLOW_CODE_ENGINES"
            @update:model-value="value => setData('engine', value)"
          />
          <wd-form-item title="执行代码" title-width="170rpx">
            <wd-textarea :model-value="node.data?.code ?? ''" placeholder="请输入执行代码" auto-height @update:model-value="value => setData('code', value)" />
          </wd-form-item>
        </wd-cell-group>
      </view>

      <!-- 内容模板 -->
      <view v-if="node.type === 'templateNode'" class="mt-24rpx overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <wd-form-item title="模板内容" title-width="170rpx">
            <wd-textarea :model-value="node.data?.template ?? ''" placeholder="请输入模板内容" auto-height @update:model-value="value => setData('template', value)" />
          </wd-form-item>
        </wd-cell-group>
      </view>

      <!-- Http 请求 -->
      <template v-if="node.type === 'httpNode'">
        <view class="mt-24rpx overflow-hidden rounded-12rpx">
          <wd-cell-group border>
            <yd-form-picker
              :model-value="node.data?.method || 'get'"
              label="请求方式"
              label-width="170rpx"
              :columns="WORKFLOW_HTTP_METHODS"
              @update:model-value="value => setData('method', value)"
            />
            <wd-form-item title="URL" title-width="170rpx">
              <wd-input :model-value="node.data?.url ?? ''" placeholder="请输入请求地址" @update:model-value="value => setData('url', value)" />
            </wd-form-item>
            <wd-form-item title="Body" title-width="170rpx">
              <wd-radio-group :model-value="node.data?.bodyType ?? ''" type="button" @update:model-value="value => setData('bodyType', value)">
                <wd-radio v-for="item in WORKFLOW_HTTP_BODY_TYPES" :key="item.value" :value="item.value">
                  {{ item.label }}
                </wd-radio>
              </wd-radio-group>
            </wd-form-item>
            <wd-form-item v-if="node.data?.bodyType === 'json'" title="JSON" title-width="170rpx">
              <wd-textarea :model-value="node.data?.bodyJson ?? ''" placeholder="请输入 JSON" auto-height @update:model-value="value => setData('bodyJson', value)" />
            </wd-form-item>
            <wd-form-item v-if="node.data?.bodyType === 'raw'" title="Raw" title-width="170rpx">
              <wd-textarea :model-value="node.data?.bodyRaw ?? ''" placeholder="请输入请求体" auto-height @update:model-value="value => setData('bodyRaw', value)" />
            </wd-form-item>
          </wd-cell-group>
        </view>
        <GraphParamList :node="node" data-key="headers" mode="input" title="Http 头信息" empty-text="无 Http 头信息" :ref-options="refOptions" />
        <GraphParamList :node="node" data-key="urlParameters" mode="input" title="URL 参数" empty-text="无 URL 参数" :ref-options="refOptions" />
        <GraphParamList v-if="node.data?.bodyType === 'form-data'" :node="node" data-key="fromData" mode="input" title="Body 参数" :ref-options="refOptions" />
        <GraphParamList v-if="node.data?.bodyType === 'x-www-form-urlencoded'" :node="node" data-key="fromUrlencoded" mode="input" title="Body 参数" :ref-options="refOptions" />
      </template>

      <!-- 参数：开始节点定义输入；结束节点引用上游作为输出；Http 节点只有输出；其余节点有输入、输出 -->
      <GraphParamList v-if="node.type === 'startNode'" :node="node" data-key="parameters" mode="start" title="输入参数" empty-text="无输入参数" />
      <GraphParamList v-else-if="node.type === 'endNode'" :node="node" data-key="outputDefs" mode="input" title="输出参数" empty-text="无输出参数" :ref-options="refOptions" />
      <template v-else>
        <GraphParamList v-if="node.type !== 'httpNode'" :node="node" data-key="parameters" mode="input" title="输入参数" empty-text="无输入参数" :ref-options="refOptions" />
        <GraphParamList :node="node" data-key="outputDefs" mode="output" title="输出参数" empty-text="无输出参数" />
      </template>

      <view class="mt-28rpx">
        <wd-button block type="primary" @click="visible = false">
          完成
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { AiToolRespVO } from '@/api/ai/tool'
import type { WorkflowGraphNode, WorkflowNameValue } from '@/pages-ai/workflow/utils'

import { computed, inject, onMounted, ref } from 'vue'

import { getSimpleToolList } from '@/api/ai/tool'
import ToolFormPicker from '@/pages-ai/tool/components/tool-form-picker.vue'
import { getWorkflowSchemaArguments, WORKFLOW_GRAPH_EDITOR_KEY, WORKFLOW_TOOL_TIMEOUTS } from '@/pages-ai/workflow/utils'
import { AiWorkflowNodeTypeEnum } from '@/utils/constants'
import { toFiniteNumber } from '@/utils/number'

import GraphParamList from './graph-param-list.vue'
import SchemaArgumentHint from './schema-argument-hint.vue'

const props = defineProps<{
  node: WorkflowGraphNode // 当前工具执行节点
}>()
const emit = defineEmits<{
  pickRef: [key: string, index: number] // 为列表项的值插入引用
}>()

const timeout = WORKFLOW_TOOL_TIMEOUTS[AiWorkflowNodeTypeEnum.TOOL]
const editor = inject(WORKFLOW_GRAPH_EDITOR_KEY)
const tools = ref<AiToolRespVO[]>([])
const loaded = ref(false)

const config = computed(() => props.node.data?.config || {})
const selectedTool = computed(() => tools.value.find(tool => tool.id === config.value.toolId))
const schemaArguments = computed(() => getWorkflowSchemaArguments(selectedTool.value?.inputSchema))
const toolOptions = computed(() => {
  const options: Array<AiToolRespVO & { disabled?: boolean }> = tools.value.map(tool => ({
    ...tool,
    name: tool.needConfirm ? `${tool.name}（需确认，不能在工作流里执行）` : tool.name,
    disabled: tool.needConfirm,
  }))
  const toolId = config.value.toolId
  if (toolId != null && !options.some(item => item.id === toolId)) {
    options.unshift({ id: toolId, name: loaded.value ? `工具 #${toolId}（不在可用列表）` : `工具 #${toolId}` } as AiToolRespVO)
  }
  return options
}) // 工具选项：需确认的工具不能选；已选工具不可用时保留编号
const outputHint = computed(() => `输出：{{${props.node.id}.text}}（结果文本）、{{${props.node.id}.json}}（结果是 JSON 时的解析结果）`)

/** 修改配置字段 */
function setConfig(key: string, value: unknown) {
  editor?.setConfig(props.node.id, key, value)
}

/** 切换工具：按入参结构重建入参，保留同名入参已填写的值 */
function handleToolChange(value?: number) {
  if (value === config.value.toolId) {
    return
  }
  const current: WorkflowNameValue[] = Array.isArray(config.value.arguments) ? config.value.arguments : []
  const tool = tools.value.find(item => item.id === value)
  setConfig('toolId', value)
  setConfig('arguments', getWorkflowSchemaArguments(tool?.inputSchema).map(item => ({
    name: item.name,
    value: current.find(argument => argument.name === item.name)?.value || '',
  })))
  editor?.setResourceName('tools', value, tool?.name)
}

/** 初始化 */
onMounted(async () => {
  try {
    tools.value = await getSimpleToolList()
  } finally {
    loaded.value = true
  }
})
</script>

<template>
  <view class="mt-24rpx">
    <!-- 工具 -->
    <view class="overflow-hidden rounded-12rpx">
      <wd-cell-group border>
        <ToolFormPicker
          :model-value="config.toolId"
          label="工具"
          label-width="170rpx"
          placeholder="请选择工具"
          :options="toolOptions"
          :show-code="false"
          @update:model-value="value => handleToolChange(value as number | undefined)"
        />
        <wd-form-item title="超时（秒）" title-width="170rpx">
          <wd-input-number
            :model-value="config.timeoutSeconds ?? ''"
            allow-null
            :min="1"
            :max="timeout.max"
            :step="1"
            :precision="0"
            :placeholder="`默认 ${timeout.default}`"
            @update:model-value="value => setConfig('timeoutSeconds', toFiniteNumber(value))"
          />
        </wd-form-item>
      </wd-cell-group>
      <view class="bg-white px-24rpx py-12rpx text-22rpx text-[#999] leading-34rpx">
        {{ selectedTool?.description || '列出你可用的工具（启用，且已公开或由你创建）；运行时按发起用户再次校验' }}
      </view>
    </view>

    <!-- 入参 -->
    <GraphParamList :node="node" data-key="arguments" mode="argument" title="入参" empty-text="无入参" @pick-ref="index => emit('pickRef', 'arguments', index)" />
    <SchemaArgumentHint :schema-arguments="schemaArguments" />

    <view class="mt-12rpx px-8rpx text-22rpx text-[#999] leading-34rpx">
      <view>入参的值整串只是一个引用时保留原始类型，其它文本按工具的入参结构转成数字、布尔、对象、数组；调用前需要用户确认的工具不能执行，需要人工把关时在前面加「人工确认」节点；不重试</view>
      <view>{{ outputHint }}</view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiMcpRespVO } from '@/api/ai/mcp'
import type { WorkflowGraphNode, WorkflowNameValue } from '@/pages-ai/workflow/utils'

import { computed, inject, onMounted, ref } from 'vue'

import { getSimpleMcpList } from '@/api/ai/mcp'
import McpFormPicker from '@/pages-ai/mcp/components/mcp-form-picker.vue'
import { getWorkflowSchemaArguments, WORKFLOW_GRAPH_EDITOR_KEY, WORKFLOW_TOOL_TIMEOUTS } from '@/pages-ai/workflow/utils'
import { AiWorkflowNodeTypeEnum } from '@/utils/constants'
import { toFiniteNumber } from '@/utils/number'

import GraphParamList from './graph-param-list.vue'
import SchemaArgumentHint from './schema-argument-hint.vue'

const props = defineProps<{
  node: WorkflowGraphNode // 当前 MCP 调用节点
}>()
const emit = defineEmits<{
  pickRef: [key: string, index: number] // 为列表项的值插入引用
}>()

const timeout = WORKFLOW_TOOL_TIMEOUTS[AiWorkflowNodeTypeEnum.MCP]
const editor = inject(WORKFLOW_GRAPH_EDITOR_KEY)
const mcps = ref<AiMcpRespVO[]>([])
const loaded = ref(false)

const config = computed(() => props.node.data?.config || {})
const tools = computed(() => mcps.value.find(mcp => mcp.id === config.value.mcpId)?.toolSchemas || []) // 选中的 MCP 服务允许使用的工具
const selectedTool = computed(() => tools.value.find(tool => tool.name === config.value.toolName))
const schemaArguments = computed(() => getWorkflowSchemaArguments(selectedTool.value?.inputSchema))
const mcpOptions = computed(() => {
  const options = mcps.value.map(mcp => ({ id: mcp.id, name: mcp.name }))
  const mcpId = config.value.mcpId
  if (mcpId != null && !options.some(item => item.id === mcpId)) {
    options.unshift({ id: mcpId, name: loaded.value ? `MCP #${mcpId}（不在可用列表）` : `MCP #${mcpId}` })
  }
  return options
}) // MCP 服务选项；已选服务不可用时保留编号
const toolColumns = computed(() => {
  const columns = tools.value.map(tool => ({ label: tool.title ? `${tool.title}（${tool.name}）` : tool.name, value: tool.name }))
  const toolName = config.value.toolName
  if (toolName && !columns.some(item => item.value === toolName)) {
    columns.unshift({ label: loaded.value ? `${toolName}（不在可用列表）` : toolName, value: toolName })
  }
  return columns
}) // 工具选项；已选工具不可用时保留名称
const outputHint = computed(() => `输出：{{${props.node.id}.text}}（结果文本）、{{${props.node.id}.json}}（结果是 JSON 时的解析结果）`)

/** 修改配置字段 */
function setConfig(key: string, value: unknown) {
  editor?.setConfig(props.node.id, key, value)
}

/** 切换 MCP 服务：清空工具与入参 */
function handleMcpChange(value?: number) {
  if (value === config.value.mcpId) {
    return
  }
  setConfig('mcpId', value)
  setConfig('toolName', undefined)
  setConfig('arguments', [])
  editor?.setResourceName('mcps', value, mcps.value.find(mcp => mcp.id === value)?.name)
}

/** 切换工具：按入参结构重建入参，保留同名入参已填写的值 */
function handleToolChange(value?: string) {
  if (value === config.value.toolName) {
    return
  }
  const current: WorkflowNameValue[] = Array.isArray(config.value.arguments) ? config.value.arguments : []
  const schema = tools.value.find(tool => tool.name === value)?.inputSchema
  setConfig('toolName', value)
  setConfig('arguments', getWorkflowSchemaArguments(schema).map(item => ({
    name: item.name,
    value: current.find(argument => argument.name === item.name)?.value || '',
  })))
}

/** 初始化 */
onMounted(async () => {
  try {
    mcps.value = await getSimpleMcpList()
  } finally {
    loaded.value = true
  }
})
</script>

<template>
  <view class="mt-24rpx">
    <!-- MCP 服务与工具 -->
    <view class="overflow-hidden rounded-12rpx">
      <wd-cell-group border>
        <McpFormPicker
          :model-value="config.mcpId"
          label="MCP 服务"
          label-width="170rpx"
          placeholder="请选择 MCP 服务"
          :options="mcpOptions"
          @update:model-value="value => handleMcpChange(value as number | undefined)"
        />
        <yd-form-picker
          :model-value="config.toolName"
          label="工具"
          label-width="170rpx"
          :columns="toolColumns"
          filterable
          :disabled="!config.mcpId"
          :placeholder="config.mcpId ? '请选择工具' : '请先选择 MCP 服务'"
          @update:model-value="handleToolChange"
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
      <view class="bg-white px-24rpx py-12rpx text-22rpx leading-34rpx">
        <view v-if="selectedTool?.description" class="text-[#999]">
          {{ selectedTool.description }}
        </view>
        <view v-else-if="config.mcpId && loaded && tools.length === 0" class="text-[#fa8c16]">
          该 MCP 服务没有允许使用的工具，请先在 MCP 管理里测试连接并勾选工具
        </view>
        <view v-else class="text-[#999]">
          列出你可用的 MCP 服务（启用，且已公开或由你创建）；运行时按发起用户再次校验
        </view>
      </view>
    </view>

    <!-- 入参 -->
    <GraphParamList :node="node" data-key="arguments" mode="argument" title="入参" empty-text="无入参" @pick-ref="index => emit('pickRef', 'arguments', index)" />
    <SchemaArgumentHint :schema-arguments="schemaArguments" />

    <view class="mt-12rpx px-8rpx text-22rpx text-[#999] leading-34rpx">
      <view>入参的值整串只是一个引用时保留原始类型，其它文本按工具的入参结构转成数字、布尔、对象、数组；不重试</view>
      <view>{{ outputHint }}</view>
    </view>
  </view>
</template>

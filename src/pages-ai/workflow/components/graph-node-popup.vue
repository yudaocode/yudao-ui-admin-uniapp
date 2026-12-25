<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai/agent'
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge/knowledge'
import type { AiModelRespVO } from '@/api/ai/model/model'
import type { WorkflowGraphNode } from '@/pages-ai/workflow/utils'

import { computed, inject, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleModelList } from '@/api/ai/model/model'
import AgentFormPicker from '@/pages-ai/agent/components/agent-form-picker.vue'
import KnowledgeFormPicker from '@/pages-ai/knowledge/components/knowledge-form-picker.vue'
import ModelFormPicker from '@/pages-ai/model/model/components/model-form-picker.vue'
import {
  getGraphNodeLabel,
  getNodeTypeTitle,
  nextWorkflowIntentId,
  validateWorkflowStructuredSchema,
  WORKFLOW_FORM_NODE_TYPES,
  WORKFLOW_GRAPH_EDITOR_KEY,
  WORKFLOW_INTENT_MAX_COUNT,
  WORKFLOW_REF_PLACEHOLDER,
  WORKFLOW_STRUCTURED_OUTPUT_DEFAULT_SCHEMA,
} from '@/pages-ai/workflow/utils'
import { AiModelTypeEnum, AiWorkflowNodeTypeEnum } from '@/utils/constants'
import { formatJson } from '@/utils/format'
import { toFiniteNumber } from '@/utils/number'

import ChannelNodeForm from './channel-node-form.vue'
import GraphParamList from './graph-param-list.vue'
import McpNodeForm from './mcp-node-form.vue'
import ToolNodeForm from './tool-node-form.vue'

const props = withDefaults(defineProps<{
  modelValue: boolean
  node?: WorkflowGraphNode // 编辑中的节点
  references?: Array<{ label: string, value: string }> // 可插入的上游引用
}>(), {
  references: () => [],
})
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const START_REF_HINT = '引用方式：{{start.参数名}}；参数名只能包含字母、数字、下划线、中划线' // 开始节点参数的引用说明

const toast = useToast()
const editor = inject(WORKFLOW_GRAPH_EDITOR_KEY)
const visible = ref(false)
const refVisible = ref(false) // 引用选择
let applyRef: ((value: string) => void) | undefined // 选中引用后的写入方式
const jsonVisible = ref(false) // 配置 JSON 是否展开
const configText = ref('') // 配置 JSON 文本
const configDirty = ref(false) // 配置 JSON 已修改未应用
const models = ref<AiModelRespVO[]>([]) // 对话模型：首次编辑大模型、意图识别节点时加载
const modelsLoaded = ref(false)

const config = computed(() => props.node?.data?.config || {})
const intents = computed<Array<{ id?: string, name?: string, description?: string }>>(() => Array.isArray(config.value.intents) ? config.value.intents : [])
const structuredError = computed(() => config.value.structuredOutput?.enabled ? validateWorkflowStructuredSchema(config.value.structuredOutput.schema) : undefined)
const hasForm = computed(() => !!props.node && WORKFLOW_FORM_NODE_TYPES.includes(props.node.type))
const refActions = computed(() => props.references.map(item => ({
  name: item.value,
  description: item.label,
})))
const needModels = computed(() => props.node?.type === AiWorkflowNodeTypeEnum.LLM || props.node?.type === AiWorkflowNodeTypeEnum.INTENT)
const modelOptions = computed(() => {
  const options: AiModelRespVO[] = models.value.map(model => ({ ...model, name: model.name || String(model.id) }))
  const modelId = config.value.modelId
  if (modelId != null && !options.some(item => item.id === modelId)) {
    options.unshift({ id: modelId, name: modelsLoaded.value ? `模型 #${modelId}（不在可用列表）` : `模型 #${modelId}` } as AiModelRespVO)
  }
  return options
}) // 模型选项；已选模型不在列表时保留编号

/** 加载对话模型选项：只加载一次 */
async function loadModels() {
  if (modelsLoaded.value) {
    return
  }
  try {
    models.value = await getSimpleModelList(AiModelTypeEnum.CHAT)
  } finally {
    modelsLoaded.value = true
  }
}

/** 选择模型：名称只用于节点卡片的摘要 */
function handleModelChange(value?: number) {
  setConfig('modelId', value)
  editor?.setResourceName('models', value, models.value.find(model => model.id === value)?.name)
}

/** 选择知识库：名称只用于节点卡片的摘要 */
function handleKnowledgeChange(items: AiKnowledgeRespVO[]) {
  editor?.setResourceName('knowledges', items[0]?.id, items[0]?.name)
}

/** 选择 Agent：名称只用于节点卡片的摘要 */
function handleAgentChange(item?: AiAgentRespVO) {
  editor?.setResourceName('agents', item?.id, item?.name)
}

/** 开关结构化输出：首次开启时带出默认 Schema */
function handleStructuredEnabled(value: boolean | string | number) {
  const current = config.value.structuredOutput || {}
  setConfig('structuredOutput', { ...current, enabled: !!value, schema: current.schema || WORKFLOW_STRUCTURED_OUTPUT_DEFAULT_SCHEMA })
}

/** 添加意图 */
function handleAddIntent() {
  if (!props.node || intents.value.length >= WORKFLOW_INTENT_MAX_COUNT) {
    return
  }
  editor?.addItem(props.node.id, 'intents', {
    id: nextWorkflowIntentId(intents.value),
    name: '',
    description: '',
  })
}

/** 修改配置字段 */
function setConfig(key: string, value: unknown) {
  if (props.node) {
    editor?.setConfig(props.node.id, key, value)
  }
}

/** 打开引用选择，选中后追加到文本末尾 */
function openRefPicker(getText: () => unknown, setText: (value: string) => void) {
  if (refActions.value.length === 0) {
    toast.warning('暂无可引用的上游输出，请先连线')
    return
  }
  applyRef = value => setText(`${getText() ?? ''}${value}`)
  refVisible.value = true
}

/** 为配置字段插入引用 */
function pickConfigRef(key: string) {
  openRefPicker(() => config.value[key], value => setConfig(key, value))
}

/** 为配置列表项的值插入引用：结束节点输出 outputs、MCP/工具入参 arguments */
function pickItemRef(key: string, index: number) {
  const nodeId = props.node?.id
  if (!nodeId) {
    return
  }
  openRefPicker(() => config.value[key]?.[index]?.value, value => editor?.setItem(nodeId, key, index, 'value', value))
}

/** 选中引用 */
function handleSelectRef({ item }: { item: { name: string } }) {
  applyRef?.(item.name)
}

/** 同步配置 JSON：未修改时跟随结构化编辑 */
function syncConfigText() {
  configText.value = formatJson(props.node?.data?.config ?? {}, '{}')
  configDirty.value = false
}

/** 应用配置 JSON：必须是对象，整体替换 data.config */
function handleApplyConfig() {
  if (!props.node) {
    return
  }
  let value: unknown
  try {
    value = JSON.parse(configText.value || '{}')
  } catch {
    toast.warning('配置不是合法 JSON')
    return
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    toast.warning('配置必须是 JSON 对象')
    return
  }
  editor?.replaceConfig(props.node.id, value as Record<string, any>)
  syncConfigText()
  toast.success('配置已应用')
}

/** 关闭弹窗；配置 JSON 未应用时提示 */
function handleDone() {
  if (configDirty.value) {
    toast.warning('配置 JSON 已修改，请先点击「应用」或「还原」')
    return
  }
  visible.value = false
}

/** 同步弹窗状态；打开时没有表单的节点直接展开配置 JSON */
watch(() => props.modelValue, (value) => {
  visible.value = value
  if (value) {
    jsonVisible.value = !hasForm.value
    syncConfigText()
  }
}, { immediate: true })

watch(visible, (value) => {
  if (!value) {
    emit('update:modelValue', false)
  }
})

/** 打开大模型、意图识别节点时加载模型选项 */
watch(() => props.modelValue && needModels.value, async (value) => {
  if (value) {
    await loadModels()
  }
}, { immediate: true })

/** 切换节点或结构化编辑后，未修改的配置 JSON 跟随更新 */
watch(() => [props.node?.id, JSON.stringify(props.node?.data?.config ?? {})], () => {
  if (!configDirty.value) {
    syncConfigText()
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
    :close-on-click-modal="!configDirty"
    custom-style="border-radius: 32rpx 32rpx 0 0; max-height: 86vh; overflow-y: auto;"
    @close="emit('update:modelValue', false)"
  >
    <view v-if="node" class="px-24rpx pb-32rpx pt-24rpx">
      <view class="mb-20rpx flex items-center justify-between">
        <view class="min-w-0 flex-1">
          <view class="truncate text-32rpx text-[#222] font-semibold">
            {{ getGraphNodeLabel(node) }}
          </view>
          <view class="mt-4rpx text-22rpx text-[#999]">
            {{ getNodeTypeTitle(node.type) }} · {{ node.id }}{{ node.parentNode ? ` · 位于循环 ${node.parentNode}` : '' }}
          </view>
        </view>
        <wd-icon name="close" size="36rpx" color="#999" @click="handleDone" />
      </view>

      <!-- 基础信息 -->
      <view class="overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <wd-form-item title="节点名称" title-width="170rpx">
            <wd-input :model-value="node.data?.name ?? ''" :placeholder="`选填，默认「${getNodeTypeTitle(node.type)}」`" @update:model-value="value => editor?.setName(node.id, value)" />
          </wd-form-item>
        </wd-cell-group>
      </view>

      <!-- 开始 -->
      <template v-if="node.type === AiWorkflowNodeTypeEnum.START">
        <view class="mt-12rpx px-8rpx text-22rpx text-[#999] leading-34rpx">
          {{ START_REF_HINT }}
        </view>
        <GraphParamList :node="node" data-key="parameters" mode="start" title="输入参数" empty-text="无输入参数" />
      </template>

      <!-- 内容模板 -->
      <view v-else-if="node.type === AiWorkflowNodeTypeEnum.TEMPLATE" class="mt-24rpx overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <wd-form-item title="模板内容" title-width="170rpx">
            <wd-textarea :model-value="config.template ?? ''" :placeholder="WORKFLOW_REF_PLACEHOLDER" auto-height @update:model-value="value => setConfig('template', value)" />
          </wd-form-item>
        </wd-cell-group>
        <view class="flex justify-end bg-white px-24rpx py-12rpx">
          <wd-button size="small" variant="plain" @click="pickConfigRef('template')">
            插入引用
          </wd-button>
        </view>
      </view>

      <!-- 大模型 -->
      <view v-else-if="node.type === AiWorkflowNodeTypeEnum.LLM" class="mt-24rpx overflow-hidden rounded-12rpx">
        <wd-cell-group border>
          <ModelFormPicker
            :model-value="config.modelId"
            label-width="170rpx"
            :options="modelOptions"
            filterable
            placeholder="请选择对话模型"
            @update:model-value="handleModelChange"
          />
          <wd-form-item title="温度" title-width="170rpx">
            <wd-input-number :model-value="config.temperature ?? ''" allow-null :min="0" :max="2" :step="0.1" :precision="1" placeholder="空则用模型配置" @update:model-value="value => setConfig('temperature', toFiniteNumber(value))" />
          </wd-form-item>
          <wd-form-item title="最大 Token" title-width="170rpx">
            <wd-input-number :model-value="config.maxTokens ?? ''" allow-null :min="1" :step="1" :precision="0" placeholder="空则用模型配置" @update:model-value="value => setConfig('maxTokens', toFiniteNumber(value))" />
          </wd-form-item>
          <wd-form-item title="系统提示词" title-width="170rpx">
            <wd-textarea :model-value="config.systemPrompt ?? ''" placeholder="选填" auto-height @update:model-value="value => setConfig('systemPrompt', value)" />
          </wd-form-item>
          <wd-form-item title="用户提示词" title-width="170rpx">
            <wd-textarea :model-value="config.userPrompt ?? ''" :placeholder="WORKFLOW_REF_PLACEHOLDER" auto-height @update:model-value="value => setConfig('userPrompt', value)" />
          </wd-form-item>
        </wd-cell-group>
        <view class="flex justify-end gap-16rpx bg-white px-24rpx py-12rpx">
          <wd-button size="small" variant="plain" @click="pickConfigRef('systemPrompt')">
            系统提示词插入引用
          </wd-button>
          <wd-button size="small" variant="plain" @click="pickConfigRef('userPrompt')">
            用户提示词插入引用
          </wd-button>
        </view>
        <!-- 结构化输出：开启后只输出符合 JSON Schema 的对象，下游可引用 structured.<属性> -->
        <wd-cell-group border>
          <wd-cell title="结构化输出" title-width="170rpx" center>
            <wd-switch :model-value="!!config.structuredOutput?.enabled" @update:model-value="handleStructuredEnabled" />
          </wd-cell>
          <wd-form-item v-if="config.structuredOutput?.enabled" title="JSON Schema" title-width="170rpx">
            <wd-textarea
              :model-value="config.structuredOutput?.schema ?? ''"
              placeholder="顶层 type 为 object，properties 至少一个属性"
              :maxlength="-1"
              auto-height
              @update:model-value="value => setConfig('structuredOutput', { ...config.structuredOutput, schema: value })"
            />
          </wd-form-item>
        </wd-cell-group>
        <view v-if="structuredError" class="bg-white px-24rpx py-12rpx text-22rpx text-[#f5222d]">
          {{ structuredError }}
        </view>
      </view>

      <!-- 意图识别 -->
      <view v-else-if="node.type === AiWorkflowNodeTypeEnum.INTENT" class="mt-24rpx">
        <view class="overflow-hidden rounded-12rpx">
          <wd-cell-group border>
            <ModelFormPicker
              :model-value="config.modelId"
              label-width="170rpx"
              :options="modelOptions"
              filterable
              placeholder="请选择对话模型"
              @update:model-value="handleModelChange"
            />
            <wd-form-item title="识别内容" title-width="170rpx">
              <wd-textarea :model-value="config.query ?? ''" :placeholder="WORKFLOW_REF_PLACEHOLDER" auto-height @update:model-value="value => setConfig('query', value)" />
            </wd-form-item>
            <wd-form-item title="补充说明" title-width="170rpx">
              <wd-textarea :model-value="config.instruction ?? ''" placeholder="选填，帮助模型区分意图" auto-height @update:model-value="value => setConfig('instruction', value)" />
            </wd-form-item>
          </wd-cell-group>
          <view class="flex justify-end gap-16rpx bg-white px-24rpx py-12rpx">
            <wd-button size="small" variant="plain" @click="pickConfigRef('query')">
              识别内容插入引用
            </wd-button>
            <wd-button size="small" variant="plain" @click="pickConfigRef('instruction')">
              补充说明插入引用
            </wd-button>
          </view>
        </view>
        <view class="mt-24rpx flex items-center justify-between px-8rpx">
          <text class="text-28rpx text-[#333] font-semibold">意图（{{ intents.length }}/{{ WORKFLOW_INTENT_MAX_COUNT }}）</text>
          <wd-button size="small" variant="plain" :disabled="intents.length >= WORKFLOW_INTENT_MAX_COUNT" @click="handleAddIntent">
            添加意图
          </wd-button>
        </view>
        <view class="mt-8rpx px-8rpx text-22rpx text-[#999] leading-34rpx">
          每个意图对应一个出口，未命中时走「其它意图」；删除意图会一并删除该出口的连线
        </view>
        <view v-for="(intent, index) in intents" :key="intent.id || index" class="mt-16rpx overflow-hidden rounded-12rpx">
          <wd-cell-group border>
            <wd-cell :title="`意图 ${index + 1}`" :value="intent.id" />
            <wd-form-item title="名称" title-width="170rpx">
              <wd-input :model-value="intent.name ?? ''" placeholder="请输入意图名称" @update:model-value="value => editor?.setItem(node.id, 'intents', index, 'name', value)" />
            </wd-form-item>
            <wd-form-item title="说明" title-width="170rpx">
              <wd-input :model-value="intent.description ?? ''" placeholder="选填" @update:model-value="value => editor?.setItem(node.id, 'intents', index, 'description', value)" />
            </wd-form-item>
          </wd-cell-group>
          <view class="flex justify-end bg-white px-24rpx py-12rpx">
            <wd-button size="small" type="danger" variant="text" :disabled="intents.length <= 1" @click="editor?.removeItem(node.id, 'intents', index)">
              删除意图
            </wd-button>
          </view>
        </view>
      </view>

      <!-- MCP 调用 -->
      <McpNodeForm v-else-if="node.type === AiWorkflowNodeTypeEnum.MCP" :node="node" @pick-ref="pickItemRef" />

      <!-- 工具执行 -->
      <ToolNodeForm v-else-if="node.type === AiWorkflowNodeTypeEnum.TOOL" :node="node" @pick-ref="pickItemRef" />

      <!-- 渠道消息 -->
      <ChannelNodeForm v-else-if="node.type === AiWorkflowNodeTypeEnum.CHANNEL" :node="node" @pick-ref="pickConfigRef" />

      <!-- 结束 -->
      <GraphParamList
        v-else-if="node.type === AiWorkflowNodeTypeEnum.END"
        :node="node"
        data-key="outputs"
        mode="output"
        title="输出"
        empty-text="至少需要一个输出"
        @pick-ref="index => pickItemRef('outputs', index)"
      />

      <!-- 知识检索、Agent：选择资源，其余配置在 JSON 中编辑 -->
      <template v-else-if="node.type === AiWorkflowNodeTypeEnum.KNOWLEDGE || node.type === AiWorkflowNodeTypeEnum.AGENT">
        <view class="mt-24rpx overflow-hidden rounded-12rpx">
          <wd-cell-group border>
            <KnowledgeFormPicker
              v-if="node.type === AiWorkflowNodeTypeEnum.KNOWLEDGE"
              :model-value="config.knowledgeId"
              label-width="170rpx"
              filterable
              @update:model-value="value => setConfig('knowledgeId', value)"
              @change="handleKnowledgeChange"
            />
            <AgentFormPicker
              v-else
              :model-value="config.agentId"
              label-width="170rpx"
              filterable
              @update:model-value="value => setConfig('agentId', value)"
              @change="handleAgentChange"
            />
          </wd-cell-group>
        </view>
        <view class="mt-16rpx rounded-12rpx bg-[#fffbe6] p-20rpx text-24rpx text-[#ad6800] leading-36rpx">
          其余配置请在下方 JSON 中编辑，未修改的字段原样保留
        </view>
      </template>

      <!-- 其余节点：表单在 PC 端编辑，移动端编辑配置 JSON -->
      <view v-else class="mt-16rpx rounded-12rpx bg-[#fffbe6] p-20rpx text-24rpx text-[#ad6800] leading-36rpx">
        {{ node.type === AiWorkflowNodeTypeEnum.LOOP ? '循环体内的节点在节点列表中缩进展示；' : '' }}该节点的配置请在下方 JSON 中编辑，未修改的字段原样保留
      </view>

      <!-- 配置 JSON -->
      <view class="mt-24rpx overflow-hidden rounded-12rpx bg-white">
        <view class="flex items-center justify-between px-24rpx py-20rpx" @click="jsonVisible = !jsonVisible">
          <text class="text-28rpx text-[#333] font-semibold">配置 JSON（data.config）{{ configDirty ? ' · 未应用' : '' }}</text>
          <wd-icon :name="jsonVisible ? 'arrow-up' : 'arrow-down'" size="28rpx" color="#999" />
        </view>
        <template v-if="jsonVisible">
          <view class="px-24rpx">
            <wd-textarea
              v-model="configText"
              placeholder="请输入 JSON 对象"
              :maxlength="-1"
              auto-height
              @update:model-value="configDirty = true"
            />
          </view>
          <view class="flex justify-end gap-16rpx px-24rpx py-12rpx">
            <wd-button size="small" variant="plain" :disabled="!configDirty" @click="syncConfigText">
              还原
            </wd-button>
            <wd-button size="small" type="primary" :disabled="!configDirty" @click="handleApplyConfig">
              应用
            </wd-button>
          </view>
        </template>
      </view>

      <view class="mt-28rpx">
        <wd-button block type="primary" @click="handleDone">
          完成
        </wd-button>
      </view>
    </view>

    <!-- 选择引用 -->
    <wd-action-sheet
      v-model="refVisible"
      title="插入引用"
      :actions="refActions"
      cancel-text="取消"
      root-portal
      @select="handleSelectRef"
    />
  </wd-popup>
</template>

<template>
  <view class="px-24rpx py-16rpx">
    <!-- 编排无法解析 -->
    <view v-if="parseError" class="rounded-12rpx bg-[#fff1f0] p-24rpx text-26rpx text-[#f5222d] leading-40rpx">
      {{ parseError }}{{ readonly ? '' : '，请切换到 JSON 编辑修正后再使用结构化编辑' }}
    </view>

    <template v-else-if="graph">
      <!-- 统计与操作 -->
      <view class="mb-16rpx flex items-center justify-between">
        <text class="text-26rpx text-[#666]">
          {{ nodeCount }} 个节点 · {{ edgeCount }} 条连线
        </text>
        <view v-if="!readonly" class="flex gap-16rpx">
          <wd-button size="small" variant="plain" @click="openConnect()">
            新增连线
          </wd-button>
          <wd-button size="small" type="primary" @click="openAddNode()">
            添加节点
          </wd-button>
        </view>
      </view>

      <view v-if="nodeCount === 0" class="rounded-12rpx bg-white py-48rpx text-center text-26rpx text-[#999]">
        暂无节点{{ readonly ? '' : '，点击「添加节点」开始编排' }}
      </view>

      <!-- 节点卡片：按连线拓扑顺序，循环体内节点缩进 -->
      <view
        v-for="item in orderedNodes"
        :key="item.node.id"
        class="mb-16rpx rounded-16rpx bg-white p-24rpx"
        :style="{ marginLeft: `${item.depth * 32}rpx` }"
        @click="openNode(item.node)"
      >
        <view class="flex items-center gap-12rpx">
          <wd-tag :type="getNodeTagType(item.node.type)" variant="light">
            {{ getNodeTypeTitle(item.node.type) }}
          </wd-tag>
          <text class="min-w-0 flex-1 truncate text-30rpx text-[#222] font-semibold">
            {{ item.node.data?.title || getNodeTypeTitle(item.node.type) }}
          </text>
          <wd-tag v-if="item.node.parentId" type="warning" variant="plain">
            循环体内
          </wd-tag>
          <text class="text-22rpx text-[#bbb]">#{{ item.node.id.slice(-6) }}</text>
        </view>
        <view v-if="item.node.data?.description" class="mt-8rpx text-24rpx text-[#999]">
          {{ item.node.data.description }}
        </view>
        <view v-for="line in getNodeSummary(item.node)" :key="line" class="mt-8rpx break-all text-24rpx text-[#666]">
          {{ line }}
        </view>

        <!-- 连线 -->
        <view v-if="getInEdges(item.node.id).length" class="mt-12rpx flex flex-wrap items-center gap-12rpx">
          <text class="text-22rpx text-[#999]">来自 ←</text>
          <view
            v-for="edge in getInEdges(item.node.id)"
            :key="edge.id"
            class="rounded-8rpx bg-[#f0f5ff] px-12rpx py-4rpx text-22rpx text-[#1677ff]"
            @click.stop="handleRemoveEdge(edge)"
          >
            {{ getNodeTitle(edge.source) }}{{ edge.sourceHandle === 'loop_handle' ? '（循环体）' : '' }}{{ readonly ? '' : ' ×' }}
          </view>
        </view>
        <view v-if="getOutEdges(item.node.id).length" class="mt-8rpx flex flex-wrap items-center gap-12rpx">
          <text class="text-22rpx text-[#999]">流向 →</text>
          <view
            v-for="edge in getOutEdges(item.node.id)"
            :key="edge.id"
            class="rounded-8rpx bg-[#f6ffed] px-12rpx py-4rpx text-22rpx text-[#389e0d]"
            @click.stop="handleRemoveEdge(edge)"
          >
            {{ getNodeTitle(edge.target) }}{{ edge.sourceHandle === 'loop_handle' ? '（循环体）' : '' }}{{ readonly ? '' : ' ×' }}
          </view>
        </view>

        <!-- 节点操作 -->
        <view v-if="!readonly" class="mt-16rpx flex justify-end gap-16rpx">
          <wd-button v-if="item.node.type !== 'endNode'" size="small" variant="plain" @click.stop="openAddNode(item.node)">
            接后续节点
          </wd-button>
          <wd-button size="small" variant="plain" @click.stop="openConnect(item.node)">
            连线
          </wd-button>
          <wd-button size="small" type="danger" variant="plain" @click.stop="handleRemoveNode(item.node)">
            删除
          </wd-button>
        </view>
      </view>

      <!-- 连线列表 -->
      <view v-if="edgeCount" class="mt-8rpx rounded-16rpx bg-white p-24rpx">
        <view class="flex items-center justify-between" @click="edgeListVisible = !edgeListVisible">
          <text class="text-28rpx text-[#333] font-semibold">全部连线（{{ edgeCount }}）</text>
          <wd-icon :name="edgeListVisible ? 'arrow-up' : 'arrow-down'" size="28rpx" color="#999" />
        </view>
        <template v-if="edgeListVisible">
          <view
            v-for="edge in graph.edges"
            :key="edge.id"
            class="mt-16rpx flex items-center justify-between gap-16rpx text-24rpx text-[#666]"
          >
            <text class="min-w-0 flex-1 break-all">
              {{ getNodeTitle(edge.source) }}{{ edge.sourceHandle === 'loop_handle' ? '（循环体）' : '' }} → {{ getNodeTitle(edge.target) }}
            </text>
            <wd-button v-if="!readonly" size="small" type="danger" variant="text" @click="handleRemoveEdge(edge)">
              删除
            </wd-button>
          </view>
        </template>
      </view>
    </template>

    <!-- 选择节点类型 -->
    <wd-action-sheet
      v-model="addVisible"
      :title="addAnchorId ? `接在「${getNodeTitle(addAnchorId)}」之后` : '添加节点'"
      :actions="nodeTypeActions"
      cancel-text="取消"
      @select="handleAddNode"
    />

    <!-- 新增连线 -->
    <wd-popup
      v-model="connectVisible"
      position="bottom"
      root-portal
      safe-area-inset-bottom
      custom-style="border-radius: 32rpx 32rpx 0 0;"
    >
      <view class="px-24rpx pb-32rpx pt-24rpx">
        <view class="mb-20rpx flex items-center justify-between">
          <text class="text-32rpx text-[#222] font-semibold">新增连线</text>
          <wd-icon name="close" size="36rpx" color="#999" @click="connectVisible = false" />
        </view>
        <view class="overflow-hidden rounded-12rpx">
          <wd-cell-group border>
            <yd-form-picker v-model="connectForm.source" label="起点节点" :columns="sourceColumns" filterable placeholder="请选择起点" />
            <yd-form-picker v-model="connectForm.target" label="终点节点" :columns="targetColumns" filterable placeholder="请选择终点" />
          </wd-cell-group>
        </view>
        <view class="mt-12rpx text-22rpx text-[#999] leading-34rpx">
          开始节点不能作为终点，结束节点不能作为起点；循环体内外节点不能直连
        </view>
        <view class="mt-24rpx">
          <wd-button block type="primary" @click="handleConnect">
            确定
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 节点编辑 -->
    <GraphNodePopup v-model="nodeVisible" :node="editingNode" :ref-options="refOptions" :models="models" />
  </view>
</template>

<script lang="ts" setup>
import type { WorkflowGraph, WorkflowGraphEdge, WorkflowGraphEditorContext, WorkflowGraphNode } from '../utils/graph'
import type { TagType } from '@wot-ui/ui/components/wd-tag/types'
import type { AiModelRespVO } from '@/api/ai1/model/model'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, provide, reactive, ref, watch } from 'vue'
import { getSimpleModelList } from '@/api/ai1/model/model'
import { AiModelTypeEnum } from '@/utils/constants'
import {
  addGraphEdge,
  addGraphNode,
  addGraphParam,
  createGraphNode,
  findGraphNode,
  getGraphRefOptions,
  getNodeTypeTitle,
  getOrderedGraphNodes,
  parseWorkflowGraph,
  removeGraphEdge,
  removeGraphNode,
  removeGraphParam,
  setGraphNodeData,
  stringifyWorkflowGraph,
  updateGraphParam,
  WORKFLOW_GRAPH_EDITOR_KEY,
  WORKFLOW_HTTP_METHODS,
  WORKFLOW_NODE_TYPES,
} from '../utils/graph'
import GraphNodePopup from './graph-node-popup.vue'

const props = withDefaults(defineProps<{
  modelValue?: string // 编排 JSON
  readonly?: boolean // 只读概览
}>(), {
  modelValue: '',
  readonly: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const toast = useToast()
const dialog = useDialog()
const graph = ref<WorkflowGraph>() // 解析后的编排，结构编辑就地修改
const parseError = ref('') // 解析失败原因
const models = ref<AiModelRespVO[]>([]) // 对话模型，同 PC 端 llm provider
const edgeListVisible = ref(false) // 是否展开连线列表
const addVisible = ref(false) // 节点类型选择
const addAnchorId = ref<string>() // 接在该节点之后
const connectVisible = ref(false) // 新增连线弹层
const connectForm = reactive<{ source?: string, target?: string }>({})
const nodeVisible = ref(false) // 节点编辑弹层
const editingNodeId = ref<string>() // 编辑中的节点
let baseline = '' // 当前编排的序列化结果，用于判断是否真的修改
let lastEmitted: string | undefined // 最近一次回传的编排

const nodeCount = computed(() => graph.value?.nodes?.length || 0)
const edgeCount = computed(() => graph.value?.edges?.length || 0)
const orderedNodes = computed(() => graph.value ? getOrderedGraphNodes(graph.value) : [])
const editingNode = computed(() => graph.value ? findGraphNode(graph.value, editingNodeId.value) : undefined)
const refOptions = computed(() => graph.value && editingNodeId.value ? getGraphRefOptions(graph.value, editingNodeId.value) : [])
const nodeTypeActions = computed(() => WORKFLOW_NODE_TYPES
  .filter(item => !addAnchorId.value || item.type !== 'startNode') // 开始节点没有输入连接点
  .map(item => ({ name: item.title, description: item.description, type: item.type })))
const nodeColumns = computed(() => orderedNodes.value.map(({ node }) => ({
  label: `${node.data?.title || getNodeTypeTitle(node.type)} · #${node.id.slice(-6)}${node.parentId ? '（循环体内）' : ''}`,
  value: node.id,
  type: node.type,
})))
const sourceColumns = computed(() => nodeColumns.value.filter(item => item.type !== 'endNode'))
const targetColumns = computed(() => nodeColumns.value.filter(item => item.type !== 'startNode'))

/** 解析外部传入的编排 */
function load(text?: string) {
  const result = parseWorkflowGraph(text)
  parseError.value = result.error || ''
  graph.value = result.graph
  baseline = result.graph ? stringifyWorkflowGraph(result.graph) : ''
}

/** 获取节点标题 */
function getNodeTitle(id: string) {
  const node = graph.value ? findGraphNode(graph.value, id) : undefined
  return node ? (node.data?.title || getNodeTypeTitle(node.type)) : `已删除节点 ${id.slice(-6)}`
}

/** 节点类型标签颜色 */
function getNodeTagType(type: string): TagType {
  if (type === 'startNode') {
    return 'success'
  }
  if (type === 'endNode') {
    return 'danger'
  }
  if (type === 'loopNode') {
    return 'warning'
  }
  return 'primary'
}

/** 输入连线 */
function getInEdges(id: string) {
  return (graph.value?.edges || []).filter(edge => edge.target === id)
}

/** 输出连线 */
function getOutEdges(id: string) {
  return (graph.value?.edges || []).filter(edge => edge.source === id)
}

/** 节点关键配置摘要 */
function getNodeSummary(node: WorkflowGraphNode) {
  const data = node.data || {}
  const lines: string[] = []
  const names = (list?: Array<{ name?: string }>) => (list || []).map(item => item.name).filter(Boolean).join('、')
  if (node.type === 'llmNode') {
    const model = models.value.find(item => item.id === data.llmId)
    lines.push(`模型：${model?.name || (data.llmId != null ? `#${data.llmId}` : '未选择')}`)
  } else if (node.type === 'codeNode') {
    lines.push(`引擎：${data.engine || 'qlexpress'}`)
  } else if (node.type === 'httpNode') {
    const method = WORKFLOW_HTTP_METHODS.find(item => item.value === (data.method || 'get'))?.label
    lines.push(`${method} ${data.url || '未填写 URL'}`)
  } else if (node.type === 'templateNode' && data.template) {
    lines.push(`模板：${String(data.template).slice(0, 40)}`)
  } else if (node.type === 'knowledgeNode') {
    lines.push(`知识库：${data.knowledgeId ?? '未选择'}`)
  }
  if (node.type === 'startNode') {
    lines.push(`输入参数：${names(data.parameters) || '无'}`)
  } else if (node.type === 'endNode') {
    lines.push(`输出参数：${names(data.outputDefs) || '无'}`)
  } else {
    if (data.parameters?.length) {
      lines.push(`输入参数：${names(data.parameters)}`)
    }
    if (data.outputDefs?.length) {
      lines.push(`输出参数：${names(data.outputDefs)}`)
    }
  }
  return lines
}

/** 打开节点编辑 */
function openNode(node: WorkflowGraphNode) {
  if (props.readonly) {
    return
  }
  editingNodeId.value = node.id
  nodeVisible.value = true
}

/** 打开节点类型选择 */
function openAddNode(anchor?: WorkflowGraphNode) {
  addAnchorId.value = anchor?.id
  addVisible.value = true
}

/** 添加节点；指定前置节点时自动连线 */
function handleAddNode({ item }: { item: { type: string } }) {
  if (!graph.value) {
    return
  }
  const anchor = findGraphNode(graph.value, addAnchorId.value)
  const node = createGraphNode(graph.value, item.type, anchor)
  addGraphNode(graph.value, node)
  if (anchor) {
    const error = addGraphEdge(graph.value, anchor.id, node.id)
    if (error) {
      toast.warning(error)
    }
  }
  editingNodeId.value = node.id
  nodeVisible.value = true
}

/** 打开新增连线 */
function openConnect(node?: WorkflowGraphNode) {
  connectForm.source = node && node.type !== 'endNode' ? node.id : undefined
  connectForm.target = undefined
  connectVisible.value = true
}

/** 新增连线 */
function handleConnect() {
  if (!graph.value || !connectForm.source || !connectForm.target) {
    toast.warning('请选择起点和终点节点')
    return
  }
  const error = addGraphEdge(graph.value, connectForm.source, connectForm.target)
  if (error) {
    toast.warning(error)
    return
  }
  connectVisible.value = false
  toast.success('已连线')
}

/** 删除连线 */
async function handleRemoveEdge(edge: WorkflowGraphEdge) {
  if (props.readonly || !graph.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '删除连线',
      msg: `确定删除「${getNodeTitle(edge.source)} → ${getNodeTitle(edge.target)}」吗？`,
    })
  } catch {
    return
  }
  removeGraphEdge(graph.value, edge.id)
}

/** 删除节点 */
async function handleRemoveNode(node: WorkflowGraphNode) {
  if (!graph.value) {
    return
  }
  const childCount = (graph.value.nodes || []).filter(item => item.parentId === node.id).length
  try {
    await dialog.confirm({
      title: '删除节点',
      msg: `确定删除「${node.data?.title || getNodeTypeTitle(node.type)}」及其连线吗？${childCount ? `循环体内的 ${childCount} 个节点也会一并删除。` : ''}`,
    })
  } catch {
    return
  }
  removeGraphNode(graph.value, node.id)
}

/** 按编号找到节点后执行修改 */
function withNode(nodeId: string, action: (node: WorkflowGraphNode) => void) {
  const node = graph.value ? findGraphNode(graph.value, nodeId) : undefined
  if (node) {
    action(node)
  }
}

provide(WORKFLOW_GRAPH_EDITOR_KEY, {
  setData: (nodeId, key, value) => withNode(nodeId, node => setGraphNodeData(node, key, value)),
  setParam: (nodeId, key, path, field, value) => withNode(nodeId, node => updateGraphParam(node, key, path, field, value)),
  addParam: (nodeId, key, parentPath) => withNode(nodeId, node => addGraphParam(node, key, parentPath)),
  removeParam: (nodeId, key, path) => withNode(nodeId, node => removeGraphParam(node, key, path)),
} satisfies WorkflowGraphEditorContext)

/** 外部编排变化（如 JSON 编辑、加载详情）时重新解析 */
watch(() => props.modelValue, (value) => {
  if (value !== lastEmitted) {
    load(value)
  }
}, { immediate: true })

/** 结构编辑后回传；序列化结果不变时不回传，避免改写未编辑的 JSON */
watch(graph, (value) => {
  if (!value || props.readonly) {
    return
  }
  const text = stringifyWorkflowGraph(value)
  if (text === baseline) {
    return
  }
  baseline = text
  lastEmitted = text
  emit('update:modelValue', text)
}, { deep: true })

/** 加载对话模型 */
onMounted(async () => {
  models.value = await getSimpleModelList(AiModelTypeEnum.CHAT)
})
</script>

<script lang="ts" setup>
import type { TagType } from '@wot-ui/ui/components/wd-tag/types'
import type { AiWorkflowResourceNames } from '@/api/ai/workflow'
import type { WorkflowGraph, WorkflowGraphEdge, WorkflowGraphEditorContext, WorkflowGraphNode } from '@/pages-ai/workflow/utils'

import { computed, provide, reactive, ref, watch } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  addGraphEdge,
  addGraphNode,
  createDefaultWorkflowGraph,
  createGraphNode,
  duplicateGraphNode,
  findGraphNode,
  getFreeRouteHandle,
  getGraphHandleLabel,
  getGraphNodeConfig,
  getGraphNodeLabel,
  getGraphNodeSummary,
  getGraphReferences,
  getNodeTypeTitle,
  getOrderedGraphNodes,
  getRouteHandles,
  isGraphNodeDuplicable,
  isLegacyWorkflowGraph,
  isWorkflowRouteNode,
  layoutWorkflowGraph,
  parseWorkflowGraph,
  removeGraphEdge,
  removeGraphNode,
  removeStaleRouteEdges,
  stringifyWorkflowGraph,
  useWorkflowHistory,
  WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES,
  WORKFLOW_GRAPH_EDITOR_KEY,
  WORKFLOW_NODE_TYPE_LABELS,
} from '@/pages-ai/workflow/utils'
import { AiWorkflowNodeTypeEnum } from '@/utils/constants'

import GraphNodeLibrary from './graph-node-library.vue'
import GraphNodePopup from './graph-node-popup.vue'

const props = withDefaults(defineProps<{
  modelValue?: string // 图 JSON
  resourceNames?: AiWorkflowResourceNames // 后端随图返回的引用资源名称，只用于摘要显示
  readonly?: boolean // 只读概览
  debuggable?: boolean // 是否显示单节点试跑入口
}>(), {
  modelValue: '',
  readonly: false,
  debuggable: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'debugNode': [nodeId: string] // 单节点试跑：由页面打开试跑弹层
}>()

const toast = useToast() // 沿用页面的 toast，由页面内的全局 wd-toast 展示
const dialog = useDialog('workflowGraph') // 独立的确认弹窗：useDialog 需要后代 wd-dialog，见模板末尾
const graph = ref<WorkflowGraph>() // 解析后的图，结构编辑就地修改
const parseError = ref('')
const pickedNames = ref<AiWorkflowResourceNames>({}) // 编辑时从选择器选中的资源名称，只用于摘要显示
const edgeListVisible = ref(false)
const addVisible = ref(false) // 节点类型选择
const addAnchorId = ref<string>() // 接在该节点之后
const addLoopId = ref<string>() // 放进该循环体
const connectVisible = ref(false) // 新增连线弹层
const connectForm = reactive<{ source?: string, target?: string, sourceHandle?: string }>({})
const nodeVisible = ref(false)
const editingNodeId = ref<string>()
let baseline = '' // 当前图的序列化结果，用于判断是否真的修改
let lastEmitted: string | undefined // 最近一次回传的图

const legacy = computed(() => isLegacyWorkflowGraph(graph.value)) // 旧版 Tinyflow 图：不能结构化编辑
const nodeCount = computed(() => graph.value?.nodes?.length || 0)
const edgeCount = computed(() => graph.value?.edges?.length || 0)
const orderedNodes = computed(() => graph.value ? getOrderedGraphNodes(graph.value) : [])
const editingNode = computed(() => graph.value ? findGraphNode(graph.value, editingNodeId.value) : undefined)
const references = computed(() => graph.value && editingNodeId.value ? getGraphReferences(graph.value, editingNodeId.value) : [])
const missingNodeTypes = computed(() => {
  const nodes = graph.value?.nodes || []
  return [AiWorkflowNodeTypeEnum.START, AiWorkflowNodeTypeEnum.END]
    .filter(type => !nodes.some(node => node.type === type))
    .filter(type => !(addAnchorId.value || addLoopId.value) || type !== AiWorkflowNodeTypeEnum.START) // 开始节点不能有入边
    .filter(type => !addLoopId.value || type !== AiWorkflowNodeTypeEnum.END)
}) // 缺失、可补回的开始、结束节点
const addTitle = computed(() => {
  if (addLoopId.value) {
    return `添加到「${getNodeTitle(addLoopId.value)}」循环体`
  }
  return addAnchorId.value ? `接在「${getNodeTitle(addAnchorId.value)}」之后` : '添加节点'
})
const nodeColumns = computed(() => orderedNodes.value.map(({ node }) => ({
  label: `${getGraphNodeLabel(node)} · ${node.id}${node.parentNode ? '（循环体内）' : ''}`,
  value: node.id,
  type: node.type,
})))
const sourceColumns = computed(() => nodeColumns.value.filter(item => item.type !== AiWorkflowNodeTypeEnum.END))
const targetColumns = computed(() => nodeColumns.value.filter(item => item.type !== AiWorkflowNodeTypeEnum.START))
const connectSourceNode = computed(() => graph.value ? findGraphNode(graph.value, connectForm.source) : undefined)
const handleColumns = computed(() => getRouteHandles(connectSourceNode.value))
const { canUndo, canRedo, record: recordHistory, undo: handleUndo, redo: handleRedo, reset: resetHistory } = useWorkflowHistory({
  snapshot: () => graph.value ? stringifyWorkflowGraph(graph.value) : '',
  restore: (snapshot) => {
    graph.value = JSON.parse(snapshot)
    if (editingNodeId.value && graph.value && !findGraphNode(graph.value, editingNodeId.value)) {
      nodeVisible.value = false
      editingNodeId.value = undefined
    }
  },
}) // 撤销、重做：以整张图为单位

/** 解析外部传入的图 */
function load(text?: string) {
  const result = parseWorkflowGraph(text)
  parseError.value = result.error || ''
  graph.value = result.graph
  baseline = result.graph ? stringifyWorkflowGraph(result.graph) : ''
  pickedNames.value = {} // 切换图后以后端随图返回的名称为准
  resetHistory()
}

/** 自动排版：按连线从左到右分层排开，只改坐标 */
function handleLayout() {
  if (!graph.value) {
    return
  }
  layoutWorkflowGraph(graph.value)
  toast.success('已自动排版')
}

/** 创建副本：复制名称与配置，不复制连线 */
function handleDuplicateNode(node: WorkflowGraphNode) {
  if (!graph.value || !isGraphNodeDuplicable(node.type)) {
    return
  }
  const created = duplicateGraphNode(graph.value, node)
  toast.success(`已创建副本 ${created.id}，请连线`)
}

/** 单节点试跑：开始、循环、人工确认不支持 */
function isDebuggable(node: WorkflowGraphNode) {
  return props.debuggable && !WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES.includes(node.type)
}

/** 获取引用资源的名称：编辑时选中的优先，其次为后端随图返回的 */
function getResourceName(key: keyof AiWorkflowResourceNames, id: unknown) {
  return pickedNames.value[key]?.[String(id)] ?? props.resourceNames?.[key]?.[String(id)]
}

/** 获取节点名称 */
function getNodeTitle(id: string) {
  const node = graph.value ? findGraphNode(graph.value, id) : undefined
  return node ? getGraphNodeLabel(node) : `已删除节点 ${id}`
}

/** 连线的出口说明：条件节点的分支 */
function getEdgeHandle(edge: WorkflowGraphEdge) {
  const label = graph.value ? getGraphHandleLabel(graph.value, edge) : ''
  return label ? `（${label}）` : ''
}

/** 节点类型标签颜色 */
function getNodeTagType(type: string): TagType {
  if (type === AiWorkflowNodeTypeEnum.START) {
    return 'success'
  }
  if (type === AiWorkflowNodeTypeEnum.END || !WORKFLOW_NODE_TYPE_LABELS[type]) {
    return 'danger'
  }
  if (type === AiWorkflowNodeTypeEnum.LOOP || type === AiWorkflowNodeTypeEnum.CONDITION) {
    return 'warning'
  }
  return 'primary'
}

/** 节点是否可删除：开始、结束节点固定 */
function isRemovable(node: WorkflowGraphNode) {
  return node.type !== AiWorkflowNodeTypeEnum.START && node.type !== AiWorkflowNodeTypeEnum.END
}

/** 输入连线 */
function getInEdges(id: string) {
  return (graph.value?.edges || []).filter(edge => edge.target === id)
}

/** 输出连线 */
function getOutEdges(id: string) {
  return (graph.value?.edges || []).filter(edge => edge.source === id)
}

/** 替换为默认图：开始 → 内容模板 → 结束 */
async function handleUseDefault() {
  if (nodeCount.value > 0) {
    try {
      await dialog.confirm({
        title: '替换为默认编排',
        msg: '当前编排会被替换为「开始 → 内容模板 → 结束」，保存后旧内容无法恢复。替换前可切换到 JSON 编辑复制备份，确定替换吗？',
      })
    } catch {
      return
    }
  }
  graph.value = createDefaultWorkflowGraph()
}

/** 打开节点编辑 */
function openNode(node: WorkflowGraphNode) {
  if (props.readonly || legacy.value) {
    return
  }
  editingNodeId.value = node.id
  nodeVisible.value = true
}

/** 打开节点类型选择：接在节点之后，或放进循环体 */
function openAddNode(anchor?: WorkflowGraphNode, loop?: WorkflowGraphNode) {
  addAnchorId.value = anchor?.id
  addLoopId.value = loop?.id
  addVisible.value = true
}

/** 循环体的末尾节点：体内没有出边指向体内节点的节点，只有一个时新节点接在其后 */
function getLoopTail(loopId: string) {
  const children = (graph.value?.nodes || []).filter(node => node.parentNode === loopId)
  const tails = children.filter(node => !getOutEdges(node.id).some(edge => children.some(child => child.id === edge.target)))
  return tails.length === 1 ? tails[0] : undefined
}

/** 添加节点；指定前置节点时自动连线 */
function handleAddNode(type: string) {
  if (!graph.value) {
    return
  }
  const anchor = addLoopId.value
    ? getLoopTail(addLoopId.value)
    : findGraphNode(graph.value, addAnchorId.value)
  const node = createGraphNode(graph.value, type, addLoopId.value ? undefined : anchor, addLoopId.value)
  addGraphNode(graph.value, node)
  if (anchor) {
    const routed = isWorkflowRouteNode(anchor.type)
    const sourceHandle = routed ? getFreeRouteHandle(graph.value, anchor) : undefined
    const error = routed && !sourceHandle
      ? `${getNodeTypeTitle(anchor.type)}的出口都已连线，请手动连线`
      : addGraphEdge(graph.value, anchor.id, node.id, sourceHandle)
    if (error) {
      toast.warning(error)
    }
  }
  editingNodeId.value = node.id
  nodeVisible.value = true
}

/** 打开新增连线 */
function openConnect(node?: WorkflowGraphNode) {
  connectForm.source = node && node.type !== AiWorkflowNodeTypeEnum.END ? node.id : undefined
  connectForm.target = undefined
  connectForm.sourceHandle = node && isWorkflowRouteNode(node.type) && graph.value
    ? getFreeRouteHandle(graph.value, node)
    : undefined
  connectVisible.value = true
}

/** 新增连线 */
function handleConnect() {
  if (!graph.value || !connectForm.source || !connectForm.target) {
    toast.warning('请选择起点和终点节点')
    return
  }
  const error = addGraphEdge(graph.value, connectForm.source, connectForm.target, connectForm.sourceHandle)
  if (error) {
    toast.warning(error)
    return
  }
  connectVisible.value = false
  toast.success('已连线')
}

/** 删除连线 */
async function handleRemoveEdge(edge: WorkflowGraphEdge) {
  if (props.readonly || legacy.value || !graph.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '删除连线',
      msg: `确定删除「${getNodeTitle(edge.source)}${getEdgeHandle(edge)} → ${getNodeTitle(edge.target)}」吗？`,
    })
  } catch {
    return
  }
  removeGraphEdge(graph.value, edge)
}

/** 删除节点 */
async function handleRemoveNode(node: WorkflowGraphNode) {
  if (!graph.value) {
    return
  }
  const childCount = (graph.value.nodes || []).filter(item => item.parentNode === node.id).length
  try {
    await dialog.confirm({
      title: '删除节点',
      msg: `确定删除「${getGraphNodeLabel(node)}」及其连线吗？${childCount ? `循环体内的 ${childCount} 个节点也会一并删除。` : ''}`,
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

/** 取节点配置中的列表；不是数组时新建 */
function getConfigList(node: WorkflowGraphNode, key: string) {
  const config = getGraphNodeConfig(node)
  if (!Array.isArray(config[key])) {
    config[key] = []
  }
  return config[key] as Record<string, any>[]
}

provide(WORKFLOW_GRAPH_EDITOR_KEY, {
  setName: (nodeId, value) => withNode(nodeId, (node) => {
    getGraphNodeConfig(node)
    if (value) {
      node.data.name = value
    } else {
      delete node.data.name
    }
  }),
  setConfig: (nodeId, key, value) => withNode(nodeId, (node) => {
    getGraphNodeConfig(node)[key] = value
  }),
  replaceConfig: (nodeId, config) => withNode(nodeId, (node) => {
    getGraphNodeConfig(node)
    node.data.config = config
    removeStaleRouteEdges(graph.value!, nodeId)
  }),
  addItem: (nodeId, key, item) => withNode(nodeId, node => getConfigList(node, key).push(item)),
  setItem: (nodeId, key, index, field, value) => withNode(nodeId, (node) => {
    const item = getConfigList(node, key)[index]
    if (item && typeof item === 'object') {
      item[field] = value
    }
  }),
  removeItem: (nodeId, key, index) => withNode(nodeId, (node) => {
    getConfigList(node, key).splice(index, 1)
    removeStaleRouteEdges(graph.value!, nodeId) // 删除分支、意图后，删除该出口的连线
  }),
  setResourceName: (key, id, name) => {
    if (id != null && name) {
      pickedNames.value[key] = { ...pickedNames.value[key], [String(id)]: name }
    }
  },
} satisfies WorkflowGraphEditorContext)

/** 切换连线起点时重选出口：条件节点默认第一个未连线的出口 */
watch(() => connectForm.source, () => {
  const node = connectSourceNode.value
  connectForm.sourceHandle = node && isWorkflowRouteNode(node.type) && graph.value
    ? getFreeRouteHandle(graph.value, node)
    : undefined
})

/** 外部图变化（如 JSON 编辑、加载详情）时重新解析 */
watch(() => props.modelValue, (value) => {
  if (value !== lastEmitted) {
    load(value)
  }
}, { immediate: true })

/** 结构编辑后回传并记录一步撤销；序列化结果不变时不回传，避免改写未编辑的 JSON */
watch(graph, (value) => {
  if (!value || props.readonly) {
    return
  }
  const text = stringifyWorkflowGraph(value)
  if (text === baseline) {
    return
  }
  recordHistory()
  baseline = text
  lastEmitted = text
  emit('update:modelValue', text)
}, { deep: true })
</script>

<template>
  <view class="px-24rpx py-16rpx">
    <!-- 图无法解析 -->
    <view v-if="parseError" class="rounded-12rpx bg-[#fff1f0] p-24rpx text-26rpx text-[#f5222d] leading-40rpx">
      {{ parseError }}{{ readonly ? '' : '，请切换到 JSON 编辑修正后再使用结构化编辑' }}
    </view>

    <template v-else-if="graph">
      <!-- 旧版 Tinyflow 编排 -->
      <view v-if="legacy" class="mb-16rpx rounded-12rpx bg-[#fffbe6] p-24rpx text-26rpx text-[#ad6800] leading-40rpx">
        <view>当前是旧版 Tinyflow 编排，节点缺少 data.config，无法运行，也不能结构化编辑。</view>
        <view v-if="!readonly" class="mt-8rpx">
          可切换到 JSON 编辑手动迁移，或替换为默认编排后重新配置。
        </view>
        <view v-if="!readonly" class="mt-16rpx flex justify-end">
          <wd-button size="small" type="warning" @click="handleUseDefault">
            替换为默认编排
          </wd-button>
        </view>
      </view>

      <!-- 统计与操作 -->
      <view class="mb-16rpx flex items-center justify-between">
        <text class="text-26rpx text-[#666]">
          {{ nodeCount }} 个节点 · {{ edgeCount }} 条连线
        </text>
        <view v-if="!readonly && !legacy" class="flex gap-16rpx">
          <wd-button size="small" variant="plain" @click="openConnect()">
            新增连线
          </wd-button>
          <wd-button size="small" type="primary" @click="openAddNode()">
            添加节点
          </wd-button>
        </view>
      </view>

      <!-- 工具栏：撤销、重做、自动排版 -->
      <view v-if="!readonly && !legacy" class="mb-16rpx flex items-center gap-16rpx">
        <wd-button size="small" variant="plain" icon="undo" :disabled="!canUndo" @click="handleUndo">
          撤销
        </wd-button>
        <wd-button size="small" variant="plain" icon="redo" :disabled="!canRedo" @click="handleRedo">
          重做
        </wd-button>
        <wd-button size="small" variant="plain" icon="layout" :disabled="nodeCount === 0" @click="handleLayout">
          自动排版
        </wd-button>
      </view>

      <view v-if="nodeCount === 0" class="rounded-12rpx bg-white py-48rpx text-center text-26rpx text-[#999]">
        <view>暂无节点</view>
        <view v-if="!readonly" class="mt-24rpx flex justify-center">
          <wd-button size="small" type="primary" @click="handleUseDefault">
            使用默认编排（开始 → 内容模板 → 结束）
          </wd-button>
        </view>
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
            {{ getGraphNodeLabel(item.node) }}
          </text>
          <wd-tag v-if="item.node.parentNode" type="warning" variant="plain">
            循环体内
          </wd-tag>
          <text class="text-22rpx text-[#bbb]">{{ item.node.id }}</text>
        </view>
        <view v-if="!WORKFLOW_NODE_TYPE_LABELS[item.node.type]" class="mt-8rpx text-24rpx text-[#f5222d]">
          节点类型不受支持，运行会失败
        </view>
        <view v-for="line in legacy ? [] : getGraphNodeSummary(item.node, getResourceName)" :key="line" class="mt-8rpx break-all text-24rpx text-[#666]">
          {{ line }}
        </view>

        <!-- 连线 -->
        <view v-if="getInEdges(item.node.id).length" class="mt-12rpx flex flex-wrap items-center gap-12rpx">
          <text class="text-22rpx text-[#999]">来自 ←</text>
          <view
            v-for="(edge, index) in getInEdges(item.node.id)"
            :key="`${edge.id}-${index}`"
            class="rounded-8rpx bg-[#f0f5ff] px-12rpx py-4rpx text-22rpx text-[#1677ff]"
            @click.stop="handleRemoveEdge(edge)"
          >
            {{ getNodeTitle(edge.source) }}{{ getEdgeHandle(edge) }}{{ readonly || legacy ? '' : ' ×' }}
          </view>
        </view>
        <view v-if="getOutEdges(item.node.id).length" class="mt-8rpx flex flex-wrap items-center gap-12rpx">
          <text class="text-22rpx text-[#999]">流向 →</text>
          <view
            v-for="(edge, index) in getOutEdges(item.node.id)"
            :key="`${edge.id}-${index}`"
            class="rounded-8rpx bg-[#f6ffed] px-12rpx py-4rpx text-22rpx text-[#389e0d]"
            @click.stop="handleRemoveEdge(edge)"
          >
            {{ getEdgeHandle(edge) }}{{ getNodeTitle(edge.target) }}{{ readonly || legacy ? '' : ' ×' }}
          </view>
        </view>

        <!-- 节点操作 -->
        <view v-if="!readonly && !legacy" class="mt-16rpx flex flex-wrap justify-end gap-16rpx">
          <wd-button v-if="isDebuggable(item.node)" size="small" variant="plain" @click.stop="emit('debugNode', item.node.id)">
            试跑
          </wd-button>
          <wd-button v-if="isGraphNodeDuplicable(item.node.type)" size="small" variant="plain" @click.stop="handleDuplicateNode(item.node)">
            副本
          </wd-button>
          <wd-button v-if="item.node.type === AiWorkflowNodeTypeEnum.LOOP" size="small" variant="plain" @click.stop="openAddNode(undefined, item.node)">
            添加循环体节点
          </wd-button>
          <wd-button v-if="item.node.type !== AiWorkflowNodeTypeEnum.END" size="small" variant="plain" @click.stop="openAddNode(item.node)">
            接后续节点
          </wd-button>
          <wd-button v-if="item.node.type !== AiWorkflowNodeTypeEnum.END" size="small" variant="plain" @click.stop="openConnect(item.node)">
            连线
          </wd-button>
          <wd-button v-if="isRemovable(item.node)" size="small" type="danger" variant="plain" @click.stop="handleRemoveNode(item.node)">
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
            v-for="(edge, index) in graph.edges"
            :key="`${edge.id}-${index}`"
            class="mt-16rpx flex items-center justify-between gap-16rpx text-24rpx text-[#666]"
          >
            <text class="min-w-0 flex-1 break-all">
              {{ getNodeTitle(edge.source) }}{{ getEdgeHandle(edge) }} → {{ getNodeTitle(edge.target) }}
            </text>
            <wd-button v-if="!readonly && !legacy" size="small" type="danger" variant="text" @click="handleRemoveEdge(edge)">
              删除
            </wd-button>
          </view>
        </template>
      </view>
    </template>

    <!-- 节点库 -->
    <GraphNodeLibrary
      v-model="addVisible"
      :title="addTitle"
      :extra-types="missingNodeTypes"
      :exclude-types="addLoopId ? [AiWorkflowNodeTypeEnum.LOOP] : []"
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
            <yd-form-picker
              v-if="isWorkflowRouteNode(connectSourceNode?.type)"
              v-model="connectForm.sourceHandle"
              label="出口"
              :columns="handleColumns"
              :placeholder="`请选择${getNodeTypeTitle(connectSourceNode?.type)}的出口`"
            />
            <yd-form-picker v-model="connectForm.target" label="终点节点" :columns="targetColumns" filterable placeholder="请选择终点" />
          </wd-cell-group>
        </view>
        <view class="mt-12rpx text-22rpx text-[#999] leading-34rpx">
          开始节点不能作为终点，结束节点不能作为起点；循环体内外节点不能直连，条件分支、意图识别的每个出口只能连一条线
        </view>
        <view class="mt-24rpx">
          <wd-button block type="primary" @click="handleConnect">
            确定
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 节点编辑 -->
    <GraphNodePopup v-model="nodeVisible" :node="editingNode" :references="references" />

    <!-- 确认弹窗 -->
    <wd-dialog selector="workflowGraph" />
  </view>
</template>

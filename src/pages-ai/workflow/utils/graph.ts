import type { InjectionKey } from 'vue'

/**
 * 工作流编排 graph 工具：与 PC 端 Tinyflow 保存的 JSON 协议一致
 *
 * 所有修改都在解析后的原对象上就地进行，未识别的字段（measured、selected、viewport 等）原样保留
 */

/** 编排节点 */
export interface WorkflowGraphNode {
  id: string
  type: string
  position?: { x: number, y: number }
  parentId?: string
  data: Record<string, any>
  [key: string]: any
}

/** 编排连线 */
export interface WorkflowGraphEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string | null
  targetHandle?: string | null
  [key: string]: any
}

/** 编排 graph */
export interface WorkflowGraph {
  nodes?: WorkflowGraphNode[]
  edges?: WorkflowGraphEdge[]
  viewport?: Record<string, any>
  [key: string]: any
}

/** 参数项：parameters、outputDefs、headers 等列表的元素 */
export interface WorkflowGraphParam {
  id?: string
  name?: string
  dataType?: string
  ref?: string
  refType?: string
  value?: string
  defaultValue?: string
  description?: string
  required?: boolean
  children?: WorkflowGraphParam[]
  nameDisabled?: boolean
  dataTypeDisabled?: boolean
  addChildDisabled?: boolean
  deleteDisabled?: boolean
  [key: string]: any
}

/** 引用候选：上游节点的输出 */
export interface WorkflowRefOption {
  label: string // 展示名：节点标题 / 参数名 (类型)
  value: string // 引用值：节点编号.参数名
}

/** 节点类型定义，与 Tinyflow 节点面板一致 */
export const WORKFLOW_NODE_TYPES = [
  { type: 'startNode', title: '开始节点', description: '开始定义输入参数' },
  { type: 'loopNode', title: '循环', description: '用于循环执行任务' },
  { type: 'llmNode', title: '大模型', description: '使用大模型处理问题' },
  { type: 'knowledgeNode', title: '知识库', description: '通过知识库获取内容' },
  { type: 'searchEngineNode', title: '搜索引擎', description: '通过搜索引擎搜索内容' },
  { type: 'httpNode', title: 'Http 请求', description: '通过 HTTP 请求获取数据' },
  { type: 'codeNode', title: '动态代码', description: '动态执行代码' },
  { type: 'templateNode', title: '内容模板', description: '通过模板引擎生成内容' },
  { type: 'internalNode', title: '内部接口', description: '执行内部提供接口' },
  { type: 'endNode', title: '结束节点', description: '结束定义输出参数' },
] as const

/** 参数类型选项 */
export const WORKFLOW_DATA_TYPES = ['String', 'Number', 'Boolean', 'File', 'Object', 'Array'].map(value => ({ label: value, value }))

/** 输入参数数据来源 */
export const WORKFLOW_REF_TYPES = [
  { label: '引用', value: 'ref' },
  { label: '固定值', value: 'input' },
]

/** 动态代码引擎 */
export const WORKFLOW_CODE_ENGINES = [
  { label: 'QLExpress', value: 'qlexpress' },
  { label: 'Groovy', value: 'groovy' },
  { label: 'JavaScript', value: 'js' },
]

/** HTTP 请求方式 */
export const WORKFLOW_HTTP_METHODS = [
  { label: 'GET', value: 'get' },
  { label: 'POST', value: 'post' },
  { label: 'PUT', value: 'put' },
  { label: 'DELETE', value: 'delete' },
  { label: 'HEAD', value: 'head' },
  { label: 'PATCH', value: 'patch' },
]

/** HTTP Body 类型 */
export const WORKFLOW_HTTP_BODY_TYPES = [
  { label: 'none', value: '' },
  { label: 'form-data', value: 'form-data' },
  { label: 'x-www-form-urlencoded', value: 'x-www-form-urlencoded' },
  { label: 'json', value: 'json' },
  { label: 'raw', value: 'raw' },
]

const ID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

/** 生成 16 位随机编号；小程序没有 crypto 时退化为 Math.random */
export function randomGraphId(length = 16) {
  const bytes = new Uint8Array(length)
  const cryptoApi = (globalThis as any).crypto
  if (cryptoApi?.getRandomValues) {
    cryptoApi.getRandomValues(bytes)
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  return Array.from(bytes, byte => ID_CHARS[byte % ID_CHARS.length]).join('')
}

/** 获取节点类型名称 */
export function getNodeTypeTitle(type?: string) {
  return WORKFLOW_NODE_TYPES.find(item => item.type === type)?.title || type || '未知节点'
}

/** 解析编排 JSON；不是对象时返回错误原因 */
export function parseWorkflowGraph(text?: string): { graph?: WorkflowGraph, error?: string } {
  try {
    const graph = JSON.parse(text || '{}')
    if (!graph || typeof graph !== 'object' || Array.isArray(graph)) {
      return { error: '工作流编排必须是 JSON 对象' }
    }
    if ((graph.nodes != null && !Array.isArray(graph.nodes)) || (graph.edges != null && !Array.isArray(graph.edges))) {
      return { error: '编排中的 nodes、edges 必须是数组' }
    }
    return { graph }
  } catch {
    return { error: '工作流编排必须是合法 JSON' }
  }
}

/** 序列化编排：与 Tinyflow 保存的紧凑 JSON 一致 */
export function stringifyWorkflowGraph(graph: WorkflowGraph) {
  return JSON.stringify(graph)
}

/** 结构编辑前确保 nodes、edges 为数组；只在首次结构编辑时写入 */
export function ensureGraphArrays(graph: WorkflowGraph) {
  if (!Array.isArray(graph.nodes)) {
    graph.nodes = []
  }
  if (!Array.isArray(graph.edges)) {
    graph.edges = []
  }
  return graph as Required<Pick<WorkflowGraph, 'nodes' | 'edges'>> & WorkflowGraph
}

/** 获取节点 */
export function findGraphNode(graph: WorkflowGraph, id?: string) {
  return graph.nodes?.find(node => node.id === id)
}

/** 给参数树补齐编号，同 Tinyflow addParameter */
function fillParamIds(params?: WorkflowGraphParam[]) {
  params?.forEach((param) => {
    if (!param.id) {
      param.id = randomGraphId()
    }
    fillParamIds(param.children)
  })
}

/** 创建参数项：只带编号，同 Tinyflow addParameter */
export function createGraphParam(base?: WorkflowGraphParam): WorkflowGraphParam {
  fillParamIds(base?.children)
  return { ...base, id: randomGraphId() }
}

/** 知识库、搜索引擎节点挂载时补齐的默认输出 */
function createDocumentsOutput(): WorkflowGraphParam {
  return createGraphParam({
    name: 'documents',
    dataType: 'Array',
    nameDisabled: true,
    dataTypeDisabled: true,
    addChildDisabled: true,
    children: [
      { name: 'title', dataType: 'String', nameDisabled: true, dataTypeDisabled: true },
      { name: 'content', dataType: 'String', nameDisabled: true, dataTypeDisabled: true },
      { name: 'documentId', dataType: 'Number', nameDisabled: true, dataTypeDisabled: true },
      { name: 'knowledgeId', dataType: 'Number', nameDisabled: true, dataTypeDisabled: true },
    ],
  })
}

/**
 * 创建节点：结构同 Tinyflow 拖入节点
 *
 * @param graph 编排
 * @param type 节点类型
 * @param anchor 接在该节点之后；循环体内的节点会让新节点进入同一循环体（同 Tinyflow 连线后的父级处理）
 */
export function createGraphNode(graph: WorkflowGraph, type: string, anchor?: WorkflowGraphNode): WorkflowGraphNode {
  const definition = WORKFLOW_NODE_TYPES.find(item => item.type === type)
  const data: Record<string, any> = {
    title: definition?.title || type,
    description: definition?.description || '',
    systemPrompt: '',
    userPrompt: '',
  }
  // Tinyflow 节点组件挂载时，对没有输出参数的节点补齐默认输出
  if (type === 'templateNode') {
    data.outputDefs = [createGraphParam({ name: 'output', dataType: 'String', dataTypeDisabled: true, deleteDisabled: true })]
  } else if (type === 'knowledgeNode' || type === 'searchEngineNode') {
    data.outputDefs = [createDocumentsOutput()]
  }
  const node: WorkflowGraphNode = {
    id: `node_${randomGraphId()}`,
    position: { x: 0, y: 0 },
    data,
    type,
  }
  if (anchor) {
    node.position = { x: (anchor.position?.x ?? 0) + 400, y: anchor.position?.y ?? 0 }
    if (anchor.parentId) {
      node.parentId = anchor.parentId
    }
  } else {
    // 放在当前最右侧节点的同一行
    let rightmost: WorkflowGraphNode | undefined
    for (const item of graph.nodes || []) {
      if (!item.parentId && (!rightmost || (item.position?.x ?? 0) > (rightmost.position?.x ?? 0))) {
        rightmost = item
      }
    }
    if (rightmost) {
      node.position = { x: (rightmost.position?.x ?? 0) + 400, y: rightmost.position?.y ?? 0 }
    }
  }
  return node
}

/** 添加节点 */
export function addGraphNode(graph: WorkflowGraph, node: WorkflowGraphNode) {
  ensureGraphArrays(graph).nodes.push(node)
}

/** 创建连线：结构同 Tinyflow 默认连线 */
export function createGraphEdge(source: string, target: string): WorkflowGraphEdge {
  return {
    markerEnd: { type: 'arrowclosed', width: 20, height: 20 },
    source,
    target,
    id: `xy-edge__${source}-${target}`,
    selected: false,
  }
}

/** 校验连线；返回空字符串表示可以连接 */
export function validateGraphEdge(graph: WorkflowGraph, sourceId: string, targetId: string) {
  const source = findGraphNode(graph, sourceId)
  const target = findGraphNode(graph, targetId)
  if (!source || !target) {
    return '请选择起点和终点节点'
  }
  if (sourceId === targetId) {
    return '不能连接节点自身'
  }
  if (source.type === 'endNode') {
    return '结束节点没有输出连接点'
  }
  if (target.type === 'startNode') {
    return '开始节点没有输入连接点'
  }
  if ((source.parentId || '') !== (target.parentId || '')) {
    return '只能连接同一层级的节点（循环体内外不能直连）'
  }
  const exists = (graph.edges || []).some(edge => edge.source === sourceId && edge.target === targetId
    && !edge.sourceHandle && !edge.targetHandle)
  if (exists) {
    return '这两个节点之间已有连线'
  }
  return ''
}

/** 添加连线；校验不通过时返回原因 */
export function addGraphEdge(graph: WorkflowGraph, sourceId: string, targetId: string) {
  const error = validateGraphEdge(graph, sourceId, targetId)
  if (error) {
    return error
  }
  ensureGraphArrays(graph).edges.push(createGraphEdge(sourceId, targetId))
  return ''
}

/**
 * 删除连线
 *
 * 同 Tinyflow：循环体内的节点失去来自循环（或循环体内节点）的输入后，移出循环体并换算为绝对坐标
 */
export function removeGraphEdge(graph: WorkflowGraph, edgeId: string) {
  const edge = graph.edges?.find(item => item.id === edgeId)
  if (!edge || !graph.edges) {
    return
  }
  graph.edges = graph.edges.filter(item => item.id !== edgeId)
  const target = findGraphNode(graph, edge.target)
  const parent = findGraphNode(graph, target?.parentId)
  if (!target || !parent) {
    return
  }
  const inEdges = graph.edges.filter(item => item.target === target.id)
  const keepInLoop = inEdges.some((item) => {
    const source = findGraphNode(graph, item.source)
    return source?.parentId || source?.type === 'loopNode'
  })
  if (!keepInLoop) {
    delete target.parentId
    target.position = {
      x: (target.position?.x ?? 0) + (parent.position?.x ?? 0),
      y: (target.position?.y ?? 0) + (parent.position?.y ?? 0),
    }
  }
}

/** 删除节点及其连线；删除循环时连同循环体内的节点 */
export function removeGraphNode(graph: WorkflowGraph, nodeId: string) {
  const ids = new Set([nodeId])
  let added = true
  while (added) {
    added = false
    for (const node of graph.nodes || []) {
      if (node.parentId && ids.has(node.parentId) && !ids.has(node.id)) {
        ids.add(node.id)
        added = true
      }
    }
  }
  if (graph.nodes) {
    graph.nodes = graph.nodes.filter(node => !ids.has(node.id))
  }
  if (graph.edges) {
    graph.edges = graph.edges.filter(edge => !ids.has(edge.source) && !ids.has(edge.target))
  }
}

/** 同层节点拓扑排序；无依赖的节点按画布坐标从左到右 */
function sortSiblings(nodes: WorkflowGraphNode[], edges: WorkflowGraphEdge[]) {
  const byPosition = (a: WorkflowGraphNode, b: WorkflowGraphNode) =>
    (a.position?.x ?? 0) - (b.position?.x ?? 0) || (a.position?.y ?? 0) - (b.position?.y ?? 0)
  const ids = new Set(nodes.map(node => node.id))
  const inDegree = new Map(nodes.map(node => [node.id, 0]))
  const siblingEdges = edges.filter(edge => ids.has(edge.source) && ids.has(edge.target))
  siblingEdges.forEach(edge => inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1))
  const result: WorkflowGraphNode[] = []
  const remaining = [...nodes].sort(byPosition)
  while (remaining.length > 0) {
    let index = remaining.findIndex(node => !inDegree.get(node.id))
    if (index < 0) {
      index = 0 // 存在环时按坐标顺序继续
    }
    const [node] = remaining.splice(index, 1)
    result.push(node)
    siblingEdges.filter(edge => edge.source === node.id)
      .forEach(edge => inDegree.set(edge.target, (inDegree.get(edge.target) || 0) - 1))
  }
  return result
}

/** 展示顺序：顶层按拓扑排序，循环体内节点紧跟其循环节点 */
export function getOrderedGraphNodes(graph: WorkflowGraph) {
  const nodes = graph.nodes || []
  const edges = graph.edges || []
  const nodeIds = new Set(nodes.map(node => node.id))
  const result: Array<{ node: WorkflowGraphNode, depth: number }> = []
  const visit = (parentId: string | undefined, depth: number) => {
    const siblings = nodes.filter(node => parentId ? node.parentId === parentId : (!node.parentId || !nodeIds.has(node.parentId)))
    for (const node of sortSiblings(siblings, edges)) {
      result.push({ node, depth })
      if (depth < 8) {
        visit(node.id, depth + 1)
      }
    }
  }
  visit(undefined, 0)
  return result
}

/** 递归收集上游节点，同 Tinyflow 引用下拉的取值范围 */
function collectAncestors(result: string[], nodeId: string, edges: WorkflowGraphEdge[]) {
  for (const edge of edges) {
    if (edge.target === nodeId && edge.source && !result.includes(edge.source)) {
      result.push(edge.source)
      collectAncestors(result, edge.source, edges)
    }
  }
}

/** 节点可被引用的输出 */
function getNodeRefOptions(node: WorkflowGraphNode, inLoop: boolean): WorkflowRefOption[] {
  const title = node.data?.title || getNodeTypeTitle(node.type)
  const typeLabel = (dataType?: string) => inLoop ? `Array<${dataType || 'String'}>` : (dataType || 'String')
  if (node.type === 'startNode') {
    return ((node.data?.parameters || []) as WorkflowGraphParam[])
      .filter(param => param.name)
      .map(param => ({ label: `${title} / ${param.name} (${typeLabel(param.dataType)})`, value: `${node.id}.${param.name}` }))
  }
  if (node.type === 'loopNode' && inLoop) {
    return [
      { label: `${title} / loopItem`, value: `${node.id}.loop` },
      { label: `${title} / index (Number)`, value: `${node.id}.index` },
    ]
  }
  const result: WorkflowRefOption[] = []
  const walk = (params: WorkflowGraphParam[] | undefined, prefix: string, labelPrefix: string) => {
    for (const param of params || []) {
      if (!param.name) {
        continue
      }
      result.push({ label: `${labelPrefix} / ${param.name} (${typeLabel(param.dataType)})`, value: `${prefix}.${param.name}` })
      walk(param.children, `${prefix}.${param.name}`, `${labelPrefix} / ${param.name}`)
    }
  }
  walk(node.data?.outputDefs, node.id, title)
  return result
}

/** 获取节点可引用的上游输出；循环体内节点还可引用所在循环的 loopItem、index */
export function getGraphRefOptions(graph: WorkflowGraph, nodeId: string): WorkflowRefOption[] {
  const current = findGraphNode(graph, nodeId)
  if (!current) {
    return []
  }
  const ancestors: string[] = []
  collectAncestors(ancestors, nodeId, graph.edges || [])
  const result: WorkflowRefOption[] = []
  for (const node of graph.nodes || []) {
    if (ancestors.includes(node.id)) {
      result.push(...getNodeRefOptions(node, node.parentId === current.id))
    }
  }
  const parent = findGraphNode(graph, current.parentId)
  if (parent?.type === 'loopNode' && !result.some(item => item.value === `${parent.id}.loop`)) {
    result.push(...getNodeRefOptions(parent, true))
  }
  return result
}

/** 展开参数树，用于移动端逐行编辑 */
export function flattenGraphParams(params?: WorkflowGraphParam[], parentPath: number[] = []) {
  const result: Array<{ param: WorkflowGraphParam, path: number[], depth: number }> = []
  ;(params || []).forEach((param, index) => {
    const path = [...parentPath, index]
    result.push({ param, path, depth: parentPath.length })
    result.push(...flattenGraphParams(param.children, path))
  })
  return result
}

/** 按路径获取参数项 */
function getGraphParamAt(node: WorkflowGraphNode, key: string, path: number[]) {
  let list: WorkflowGraphParam[] | undefined = node.data?.[key]
  let item: WorkflowGraphParam | undefined
  for (const index of path) {
    item = list?.[index]
    list = item?.children
  }
  return item
}

/** 修改节点数据的单个字段；未编辑的字段保持不变 */
export function setGraphNodeData(node: WorkflowGraphNode, key: string, value: unknown) {
  if (!node.data) {
    node.data = {}
  }
  node.data[key] = value
}

/** 修改参数项的单个字段，同 Tinyflow 参数编辑 */
export function updateGraphParam(node: WorkflowGraphNode, key: string, path: number[], field: string, value: unknown) {
  const item = getGraphParamAt(node, key, path)
  if (item) {
    item[field] = value
  }
}

/** 新增参数项；传入父路径时作为子参数追加 */
export function addGraphParam(node: WorkflowGraphNode, key: string, parentPath?: number[]) {
  const param = createGraphParam()
  if (parentPath?.length) {
    const parent = getGraphParamAt(node, key, parentPath)
    if (parent) {
      parent.children = [...(parent.children || []), param]
    }
    return
  }
  const list = node.data?.[key]
  if (Array.isArray(list)) {
    list.push(param)
  } else {
    setGraphNodeData(node, key, [param])
  }
}

/** 删除参数项 */
export function removeGraphParam(node: WorkflowGraphNode, key: string, path: number[]) {
  const container = path.length > 1 ? getGraphParamAt(node, key, path.slice(0, -1))?.children : node.data?.[key]
  if (Array.isArray(container)) {
    container.splice(path[path.length - 1], 1)
  }
}

/** 结构化编辑上下文：由 graph-editor 提供，子组件只通过它修改编排 */
export interface WorkflowGraphEditorContext {
  setData: (nodeId: string, key: string, value: unknown) => void
  setParam: (nodeId: string, key: string, path: number[], field: string, value: unknown) => void
  addParam: (nodeId: string, key: string, parentPath?: number[]) => void
  removeParam: (nodeId: string, key: string, path: number[]) => void
}

export const WORKFLOW_GRAPH_EDITOR_KEY: InjectionKey<WorkflowGraphEditorContext> = Symbol('workflowGraphEditor')

import type { InjectionKey } from 'vue'
import type { AiWorkflowResourceNames } from '@/api/ai/workflow'

import {
  AiMusicGenerateModeEnum,
  AiVideoModeEnum,
  AiVideoTypeEnum,
  AiWorkflowNodeTypeEnum,
} from '@/utils/constants'

/**
 * 工作流图工具：读写 Vue Flow 图的 JSON 协议，与 PC 端、后端 AiWorkflowGraphParser 一致
 *
 * 1. 节点 type 见 AiWorkflowNodeTypeEnum，配置放在 data.config，自定义名称放在 data.name；循环体内的节点用 parentNode 指向所在循环
 * 2. 引用格式为 {{节点编号.字段}}；开始节点的字段为参数名，模板节点的字段为 output
 * 3. 条件分支、意图识别的出边用 sourceHandle 区分出口：case:<分支编号 / 意图编号> 或 default
 * 4. 所有修改都在解析后的原对象上就地进行，未识别的字段（width、height、viewport 等）原样保留
 */

/** 图中的节点 */
export interface WorkflowGraphNode {
  id: string // 节点编号，在图内唯一，也是引用中的节点编号
  type: string // 节点类型，见 AiWorkflowNodeTypeEnum
  position?: { x: number, y: number } // 画布坐标，只影响展示；循环体内的节点相对所在循环
  data: { name?: string, config: Record<string, any>, [key: string]: any } // name 为自定义名称；config 为节点配置
  parentNode?: string // 所在的循环节点编号
  [key: string]: any
}

/** 图中的连线 */
export interface WorkflowGraphEdge {
  id: string // 连线编号：edge_N
  source: string // 起点节点编号
  target: string // 终点节点编号
  sourceHandle?: string | null // 条件节点的出口：case:分支编号 或 default；普通节点为空
  [key: string]: any
}

/** 工作流图：保存时序列化为 JSON 字符串，即工作流的 graph 字段 */
export interface WorkflowGraph {
  nodes?: WorkflowGraphNode[]
  edges?: WorkflowGraphEdge[]
  [key: string]: any
}

/** 开始节点的参数（data.config.parameters），运行时作为调用参数填写 */
export interface WorkflowStartParameter {
  name: string // 参数名，引用为 {{start.参数名}}
  required?: boolean // 是否必填
  [key: string]: any
}

/** 名称、值对：结束节点的输出（data.config.outputs）等 */
export interface WorkflowNameValue {
  name: string
  value?: string // 可以包含引用
  [key: string]: any
}

export const WORKFLOW_NODE_TYPE_LABELS: Record<string, string> = {
  [AiWorkflowNodeTypeEnum.START]: '开始',
  [AiWorkflowNodeTypeEnum.TEMPLATE]: '内容模板',
  [AiWorkflowNodeTypeEnum.LLM]: '大模型',
  [AiWorkflowNodeTypeEnum.KNOWLEDGE]: '知识检索',
  [AiWorkflowNodeTypeEnum.CONDITION]: '条件分支',
  [AiWorkflowNodeTypeEnum.HTTP]: 'HTTP 请求',
  [AiWorkflowNodeTypeEnum.CODE]: 'JS 代码',
  [AiWorkflowNodeTypeEnum.AGENT]: 'Agent',
  [AiWorkflowNodeTypeEnum.SEARCH]: '联网搜索',
  [AiWorkflowNodeTypeEnum.LOOP]: '循环',
  [AiWorkflowNodeTypeEnum.CONFIRM]: '人工确认',
  [AiWorkflowNodeTypeEnum.IMAGE]: '生图',
  [AiWorkflowNodeTypeEnum.OCR]: '文字识别',
  [AiWorkflowNodeTypeEnum.ASR]: '语音识别',
  [AiWorkflowNodeTypeEnum.SPEECH]: '语音合成',
  [AiWorkflowNodeTypeEnum.VIDEO]: '生成视频',
  [AiWorkflowNodeTypeEnum.MUSIC]: '生成音乐',
  [AiWorkflowNodeTypeEnum.MINDMAP]: '思维导图',
  [AiWorkflowNodeTypeEnum.MCP]: 'MCP 调用',
  [AiWorkflowNodeTypeEnum.TOOL]: '工具执行',
  [AiWorkflowNodeTypeEnum.INTENT]: '意图识别',
  [AiWorkflowNodeTypeEnum.CHANNEL]: '渠道消息',
  [AiWorkflowNodeTypeEnum.END]: '结束',
} // 节点类型的名称

export const WORKFLOW_NODE_DESCRIPTIONS: Record<string, string> = {
  [AiWorkflowNodeTypeEnum.START]: '工作流的入口，定义运行时填写的参数',
  [AiWorkflowNodeTypeEnum.END]: '工作流的出口，定义最终输出',
  [AiWorkflowNodeTypeEnum.TEMPLATE]: '把上游节点的输出拼成一段文本',
  [AiWorkflowNodeTypeEnum.LLM]: '调用对话模型生成文本，可以要求按 JSON Schema 输出',
  [AiWorkflowNodeTypeEnum.AGENT]: '调用一个智能体完成任务，智能体可以使用自己的工具与知识库',
  [AiWorkflowNodeTypeEnum.KNOWLEDGE]: '从知识库检索与问题相关的片段',
  [AiWorkflowNodeTypeEnum.INTENT]: '由模型判断内容属于哪个意图，走对应的出口',
  [AiWorkflowNodeTypeEnum.SEARCH]: '联网搜索，返回结果列表',
  [AiWorkflowNodeTypeEnum.CONDITION]: '按条件走不同的出口',
  [AiWorkflowNodeTypeEnum.LOOP]: '对列表里的每一项执行一遍循环体内的节点',
  [AiWorkflowNodeTypeEnum.CONFIRM]: '暂停运行，等待人工确认或填写表单后继续',
  [AiWorkflowNodeTypeEnum.HTTP]: '请求一个 HTTP 接口',
  [AiWorkflowNodeTypeEnum.CODE]: '执行一段 JavaScript 代码处理数据',
  [AiWorkflowNodeTypeEnum.MCP]: '直接调用 MCP 服务的一个工具，不经过模型',
  [AiWorkflowNodeTypeEnum.TOOL]: '直接执行工具管理里的一个工具，不经过模型',
  [AiWorkflowNodeTypeEnum.CHANNEL]: '往飞书、钉钉、企业微信、邮件等消息渠道推送一条消息',
  [AiWorkflowNodeTypeEnum.IMAGE]: '按提示词生成图片',
  [AiWorkflowNodeTypeEnum.OCR]: '识别图片、文档里的文字',
  [AiWorkflowNodeTypeEnum.ASR]: '把语音转成文字',
  [AiWorkflowNodeTypeEnum.SPEECH]: '把文字合成语音',
  [AiWorkflowNodeTypeEnum.VIDEO]: '按提示词生成视频',
  [AiWorkflowNodeTypeEnum.MUSIC]: '按提示词生成音乐',
  [AiWorkflowNodeTypeEnum.MINDMAP]: '把内容整理成思维导图',
} // 节点类型的一句话说明，节点库里展示

/** 节点库的分组：按此顺序展示 */
export interface WorkflowNodeGroup {
  key: string
  label: string
  types: string[] // 组内可添加的节点类型
}

export const WORKFLOW_NODE_GROUPS: WorkflowNodeGroup[] = [
  { key: 'basic', label: '基础', types: [AiWorkflowNodeTypeEnum.TEMPLATE] },
  {
    key: 'ai',
    label: 'AI',
    types: [
      AiWorkflowNodeTypeEnum.LLM,
      AiWorkflowNodeTypeEnum.AGENT,
      AiWorkflowNodeTypeEnum.KNOWLEDGE,
      AiWorkflowNodeTypeEnum.INTENT,
      AiWorkflowNodeTypeEnum.SEARCH,
    ],
  },
  {
    key: 'logic',
    label: '逻辑',
    types: [AiWorkflowNodeTypeEnum.CONDITION, AiWorkflowNodeTypeEnum.LOOP, AiWorkflowNodeTypeEnum.CONFIRM],
  },
  {
    key: 'integration',
    label: '集成',
    types: [
      AiWorkflowNodeTypeEnum.HTTP,
      AiWorkflowNodeTypeEnum.CODE,
      AiWorkflowNodeTypeEnum.MCP,
      AiWorkflowNodeTypeEnum.TOOL,
      AiWorkflowNodeTypeEnum.CHANNEL,
    ],
  },
  {
    key: 'media',
    label: '多模态',
    types: [
      AiWorkflowNodeTypeEnum.IMAGE,
      AiWorkflowNodeTypeEnum.OCR,
      AiWorkflowNodeTypeEnum.ASR,
      AiWorkflowNodeTypeEnum.SPEECH,
      AiWorkflowNodeTypeEnum.VIDEO,
      AiWorkflowNodeTypeEnum.MUSIC,
      AiWorkflowNodeTypeEnum.MINDMAP,
    ],
  },
] // 节点库分组；开始、结束节点固定各一个，不在其中

export const WORKFLOW_ADDABLE_NODE_TYPES: string[] = WORKFLOW_NODE_GROUPS.flatMap(group => group.types) // 可添加、删除的节点

export const WORKFLOW_FORM_NODE_TYPES: string[] = [
  AiWorkflowNodeTypeEnum.START,
  AiWorkflowNodeTypeEnum.TEMPLATE,
  AiWorkflowNodeTypeEnum.LLM,
  AiWorkflowNodeTypeEnum.INTENT,
  AiWorkflowNodeTypeEnum.MCP,
  AiWorkflowNodeTypeEnum.TOOL,
  AiWorkflowNodeTypeEnum.CHANNEL,
  AiWorkflowNodeTypeEnum.END,
] // 移动端提供表单的节点；其余节点通过配置 JSON 编辑

export const WORKFLOW_TOOL_TIMEOUTS: Record<string, { default: number, max: number }> = {
  [AiWorkflowNodeTypeEnum.MCP]: { default: 60, max: 120 },
  [AiWorkflowNodeTypeEnum.TOOL]: { default: 30, max: 60 },
  [AiWorkflowNodeTypeEnum.CHANNEL]: { default: 30, max: 60 },
} // MCP 调用、工具执行、渠道消息的超时秒数：不填用默认值，最大值对应后端校验

export const WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES: string[] = [
  AiWorkflowNodeTypeEnum.START,
  AiWorkflowNodeTypeEnum.LOOP,
  AiWorkflowNodeTypeEnum.CONFIRM,
] // 不支持单节点试跑：开始节点没有执行逻辑，循环、人工确认依赖整次运行

export const WORKFLOW_INTENT_MAX_COUNT = 20 // 意图个数上限，对应后端 AiWorkflowRunGraphValidator.INTENT_MAX_COUNT

export const WORKFLOW_STRUCTURED_OUTPUT_DEFAULT_SCHEMA = JSON.stringify({
  type: 'object',
  properties: {
    result: {
      type: 'string',
      description: '结果',
    },
  },
  required: ['result'],
}, null, 2) // 结构化输出默认的 JSON Schema

export const WORKFLOW_TEMPLATE_OUTPUT_KEY = 'output' // 模板节点的输出字段，对应后端 AiWorkflowGraphParser.OUTPUT_TEMPLATE

export const WORKFLOW_CONDITION_DEFAULT_HANDLE = 'default' // 条件节点默认出口的 sourceHandle

export const WORKFLOW_LOOP_ITEM_FIELDS = ['item', 'index'] // 循环体内可引用的循环字段：当前元素、当前轮次（从 0 开始）

export const WORKFLOW_LOOP_BODY_OFFSET = { x: 30, y: 90 } // 循环体内新节点的起始位置，相对循环

export const WORKFLOW_REF_PLACEHOLDER = '可用 {{节点编号.字段}} 引用上游输出' // 可引用文本的占位提示；须用动态绑定，小程序模板会解析静态属性里的 {{}}

export const WORKFLOW_START_PARAMETER_NAME_PATTERN = /^[\w-]+$/ // 开始节点的参数名：字母、数字、下划线、中划线（引用表达式的字段规则）

const WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS: Record<string, string[]> = {
  [AiWorkflowNodeTypeEnum.LLM]: ['text', 'usage.totalTokens'],
  [AiWorkflowNodeTypeEnum.KNOWLEDGE]: ['text', 'chunks', 'degraded'],
  [AiWorkflowNodeTypeEnum.CONDITION]: ['branch'],
  [AiWorkflowNodeTypeEnum.HTTP]: ['statusCode', 'contentType', 'body'],
  [AiWorkflowNodeTypeEnum.AGENT]: ['text', 'usage.totalTokens'],
  [AiWorkflowNodeTypeEnum.SEARCH]: ['text', 'results', 'total'],
  [AiWorkflowNodeTypeEnum.IMAGE]: ['url', 'urls', 'imageId', 'width', 'height'],
  [AiWorkflowNodeTypeEnum.OCR]: ['text', 'ocrId'],
  [AiWorkflowNodeTypeEnum.ASR]: ['text', 'asrId'],
  [AiWorkflowNodeTypeEnum.SPEECH]: ['url', 'speechId', 'format'],
  [AiWorkflowNodeTypeEnum.VIDEO]: ['url', 'videoId', 'duration'],
  [AiWorkflowNodeTypeEnum.MUSIC]: ['url', 'urls', 'musicId', 'musicIds', 'title', 'coverUrl', 'duration'],
  [AiWorkflowNodeTypeEnum.MINDMAP]: ['text', 'mindMapId', 'usage.totalTokens'],
  [AiWorkflowNodeTypeEnum.MCP]: ['text', 'json'],
  [AiWorkflowNodeTypeEnum.TOOL]: ['text', 'json'],
  [AiWorkflowNodeTypeEnum.INTENT]: ['branch', 'intent', 'reason'],
  [AiWorkflowNodeTypeEnum.CHANNEL]: ['success'],
} // 固定输出的节点可被引用的字段；JS 代码、循环、人工确认的字段由配置决定，大模型、Agent 开启结构化输出时另有 structured.<属性>

const WORKFLOW_CODE_DEFAULT = 'function main(input) {\n  // input 为输入变量组成的对象，返回对象的字段即节点输出\n  return { result: input.text }\n}' // JS 代码节点默认的代码

/** 获取节点类型名称；未知类型显示类型本身 */
export function getNodeTypeTitle(type?: string) {
  return (type && WORKFLOW_NODE_TYPE_LABELS[type]) || type || '未知节点'
}

/** 获取节点展示名：自定义名称优先，否则为类型名称 */
export function getGraphNodeLabel(node: WorkflowGraphNode) {
  const name = node.data?.name
  return (typeof name === 'string' && name.trim()) || getNodeTypeTitle(node.type)
}

/** 新建工作流的默认图：开始 → 内容模板 → 结束，可直接运行 */
export function createDefaultWorkflowGraph(): WorkflowGraph {
  return {
    nodes: [
      {
        id: 'start',
        type: AiWorkflowNodeTypeEnum.START,
        position: { x: 80, y: 200 },
        data: { config: { parameters: [{ name: 'name', required: true }] } },
      },
      {
        id: 'template_1',
        type: AiWorkflowNodeTypeEnum.TEMPLATE,
        position: { x: 400, y: 200 },
        data: { config: { template: '你好，{{start.name}}' } },
      },
      {
        id: 'end',
        type: AiWorkflowNodeTypeEnum.END,
        position: { x: 720, y: 200 },
        data: { config: { outputs: [{ name: 'text', value: `{{template_1.${WORKFLOW_TEMPLATE_OUTPUT_KEY}}}` }] } },
      },
    ],
    edges: [
      { id: 'edge_1', source: 'start', target: 'template_1' },
      { id: 'edge_2', source: 'template_1', target: 'end' },
    ],
  }
}

/** 解析图 JSON；不是对象时返回错误原因 */
export function parseWorkflowGraph(text?: string): { graph?: WorkflowGraph, error?: string } {
  try {
    const graph = JSON.parse(text || '{}')
    if (!graph || typeof graph !== 'object' || Array.isArray(graph)) {
      return {
        error: '工作流编排必须是 JSON 对象',
      }
    }
    if ((graph.nodes != null && !Array.isArray(graph.nodes)) || (graph.edges != null && !Array.isArray(graph.edges))) {
      return {
        error: '编排中的 nodes、edges 必须是数组',
      }
    }
    return {
      graph,
    }
  } catch {
    return {
      error: '工作流编排必须是合法 JSON',
    }
  }
}

/** 序列化图：紧凑 JSON */
export function stringifyWorkflowGraph(graph: WorkflowGraph) {
  return JSON.stringify(graph)
}

/** 是否为旧版 Tinyflow 图：有节点，但没有一个节点的 data.config 是对象 */
export function isLegacyWorkflowGraph(graph?: WorkflowGraph) {
  const nodes = graph?.nodes || []
  return nodes.length > 0 && !nodes.some((node) => {
    const config = node?.data?.config
    return config !== null && typeof config === 'object' && !Array.isArray(config)
  })
}

/** 获取节点 */
export function findGraphNode(graph: WorkflowGraph, id?: string) {
  return id ? graph.nodes?.find(node => node.id === id) : undefined
}

/** 获取节点配置；缺省时补齐为空对象，便于就地编辑 */
export function getGraphNodeConfig(node: WorkflowGraphNode): Record<string, any> {
  if (!node.data || typeof node.data !== 'object') {
    node.data = { config: {} }
  }
  const config = node.data.config
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    node.data.config = {}
  }
  return node.data.config
}

/** 生成编号：{prefix}_N，N 取当前最大值 + 1 */
function nextSequenceId(prefix: string, ids: string[]) {
  const pattern = new RegExp(`^${prefix}_(\\d+)$`)
  let max = 0
  ids.forEach((id) => {
    const match = pattern.exec(id)
    if (match) {
      max = Math.max(max, Number(match[1]))
    }
  })
  return `${prefix}_${max + 1}`
}

/** 新节点的默认配置，同 PC 端节点面板 */
function createWorkflowNodeConfig(type: string): Record<string, any> {
  switch (type) {
    case AiWorkflowNodeTypeEnum.START:
      return {
        parameters: [],
      }
    case AiWorkflowNodeTypeEnum.END:
      return {
        outputs: [],
      }
    case AiWorkflowNodeTypeEnum.TEMPLATE:
      return {
        template: '',
      }
    case AiWorkflowNodeTypeEnum.LLM:
      return {
        modelId: undefined,
        systemPrompt: '',
        userPrompt: '',
      }
    case AiWorkflowNodeTypeEnum.KNOWLEDGE:
      return {
        knowledgeId: undefined,
        query: '',
      }
    case AiWorkflowNodeTypeEnum.CONDITION:
      return {
        cases: [{ id: 'case_1', logic: 'AND', conditions: [{ left: '', operator: 'EQ', right: '' }] }],
      }
    case AiWorkflowNodeTypeEnum.HTTP:
      return {
        method: 'GET',
        url: '',
        params: [],
        headers: [],
        bodyType: 'none',
        body: '',
      }
    case AiWorkflowNodeTypeEnum.CODE:
      return {
        inputs: [{ name: 'text', value: '' }],
        code: WORKFLOW_CODE_DEFAULT,
      }
    case AiWorkflowNodeTypeEnum.AGENT:
      return {
        agentId: undefined,
        prompt: '',
      }
    case AiWorkflowNodeTypeEnum.SEARCH:
      return {
        query: '',
        count: 5,
      }
    case AiWorkflowNodeTypeEnum.LOOP:
      return {
        mode: 'ARRAY',
        items: '',
        maxIterations: 20,
        outputs: [],
      }
    case AiWorkflowNodeTypeEnum.CONFIRM:
      return {
        message: '',
        fields: [{ name: 'approved', label: '是否通过', type: 'boolean', required: true }],
      }
    case AiWorkflowNodeTypeEnum.IMAGE:
      return {
        modelId: undefined,
        prompt: '',
        referenceImageUrls: [],
      }
    case AiWorkflowNodeTypeEnum.OCR:
    case AiWorkflowNodeTypeEnum.ASR:
      return {
        modelId: undefined,
        fileUrl: '',
      }
    case AiWorkflowNodeTypeEnum.SPEECH:
      return {
        modelId: undefined,
        inputText: '',
        voice: '',
        format: '',
      }
    case AiWorkflowNodeTypeEnum.VIDEO:
      return {
        modelId: undefined,
        type: AiVideoTypeEnum.GENERATE,
        mode: AiVideoModeEnum.TEXT,
        prompt: '',
        options: {},
        inputUrls: {},
      }
    case AiWorkflowNodeTypeEnum.MUSIC:
      return {
        modelId: undefined,
        generateMode: AiMusicGenerateModeEnum.INSPIRATION,
        prompt: '',
        makeInstrumental: false,
      }
    case AiWorkflowNodeTypeEnum.MINDMAP:
      return {
        modelId: undefined,
        prompt: '',
      }
    case AiWorkflowNodeTypeEnum.MCP:
      return {
        mcpId: undefined,
        toolName: undefined,
        arguments: [],
      }
    case AiWorkflowNodeTypeEnum.TOOL:
      return {
        toolId: undefined,
        arguments: [],
      }
    case AiWorkflowNodeTypeEnum.INTENT:
      return {
        modelId: undefined,
        query: '',
        instruction: '',
        intents: [{
          id: 'intent_1',
          name: '',
          description: '',
        }],
      }
    case AiWorkflowNodeTypeEnum.CHANNEL:
      return {
        channelId: undefined,
        title: '',
        content: '',
      }
    default:
      return {}
  }
}

/** 生成意图编号：intent_N，N 取当前最大值 + 1 */
export function nextWorkflowIntentId(intents: Array<{ id?: string }>) {
  return nextSequenceId('intent', intents.map(item => String(item?.id ?? '')))
}

/** 解析结构化输出的 JSON Schema；不是 JSON 对象时返回 undefined */
function parseStructuredSchema(schema?: string): Record<string, any> | undefined {
  try {
    const result = JSON.parse(schema || '')
    return result && typeof result === 'object' && !Array.isArray(result) ? result : undefined
  } catch {
    return undefined
  }
}

/** 校验结构化输出的 JSON Schema，规则对应后端 AiWorkflowStructuredOutputUtils#validateSchema；通过时返回 undefined */
export function validateWorkflowStructuredSchema(schema?: string): string | undefined {
  if (!schema?.trim()) {
    return 'JSON Schema 不能为空'
  }
  const schemaObj = parseStructuredSchema(schema)
  if (!schemaObj) {
    return 'JSON Schema 不是合法的 JSON 对象'
  }
  if (schemaObj.type !== 'object') {
    return 'JSON Schema 顶层的 type 必须是 object'
  }
  const properties = schemaObj.properties
  if (!properties || typeof properties !== 'object' || Object.keys(properties).length === 0) {
    return 'JSON Schema 的 properties 至少需要一个属性'
  }
  const missing = (Array.isArray(schemaObj.required) ? schemaObj.required : []).find((name: string) => !(name in properties))
  return missing === undefined ? undefined : `JSON Schema 的 required 里的属性(${missing})没有在 properties 定义`
}

/** 解析工具入参 JSON Schema 的第一层属性，用于 MCP 调用、工具执行节点生成入参 */
export function getWorkflowSchemaArguments(inputSchema?: string | Record<string, any>): Array<{ name: string, type?: string, description?: string, required: boolean }> {
  let schema: Record<string, any> | undefined
  try {
    schema = typeof inputSchema === 'string' ? JSON.parse(inputSchema || '{}') : inputSchema
  } catch {
    schema = undefined
  }
  const properties = schema?.properties
  if (!properties || typeof properties !== 'object') {
    return []
  }
  const required: string[] = Array.isArray(schema?.required) ? schema.required : []
  return Object.keys(properties).map(name => ({
    name,
    type: typeof properties[name]?.type === 'string' ? properties[name].type : undefined,
    description: properties[name]?.description,
    required: required.includes(name),
  }))
}

/** 大模型、Agent 开启结构化输出时可引用的字段：structured.<Schema 的第一层属性> */
function getStructuredOutputFields(config?: Record<string, any>): string[] {
  const structuredOutput = config?.structuredOutput
  if (!structuredOutput?.enabled) {
    return []
  }
  const properties = parseStructuredSchema(structuredOutput.schema)?.properties
  return properties && typeof properties === 'object' ? Object.keys(properties).map(name => `structured.${name}`) : []
}

/**
 * 创建节点：编号为 {type}_N，开始、结束节点固定为 start、end（已被占用时同样按序号）
 *
 * @param graph 工作流图
 * @param type 节点类型
 * @param anchor 接在该节点之后：放在其右侧，并进入同一循环体
 * @param loopId 放进该循环体，排在已有体内节点右侧；优先于 anchor
 */
export function createGraphNode(graph: WorkflowGraph, type: string, anchor?: WorkflowGraphNode, loopId?: string): WorkflowGraphNode {
  const ids = (graph.nodes || []).map(node => node.id)
  const fixedId = type === AiWorkflowNodeTypeEnum.START || type === AiWorkflowNodeTypeEnum.END ? type : undefined
  const node: WorkflowGraphNode = {
    id: fixedId && !ids.includes(fixedId) ? fixedId : nextSequenceId(type, ids),
    type,
    position: { x: 0, y: 0 },
    data: { config: createWorkflowNodeConfig(type) },
  }
  const parentNode = loopId || anchor?.parentNode
  if (parentNode && type !== AiWorkflowNodeTypeEnum.LOOP) {
    node.parentNode = parentNode
  }
  if (loopId) {
    const children = (graph.nodes || []).filter(item => item.parentNode === loopId)
    const maxX = Math.max(WORKFLOW_LOOP_BODY_OFFSET.x - 260, ...children.map(item => item.position?.x ?? 0))
    node.position = { x: maxX + 260, y: WORKFLOW_LOOP_BODY_OFFSET.y }
  } else if (anchor) {
    node.position = { x: (anchor.position?.x ?? 0) + 320, y: anchor.position?.y ?? 0 }
  } else {
    // 放在顶层节点下方，由用户连线
    const maxY = Math.max(0, ...(graph.nodes || []).filter(item => !item.parentNode).map(item => item.position?.y ?? 0))
    node.position = { x: 400, y: maxY + 160 }
  }
  return node
}

/** 添加节点 */
export function addGraphNode(graph: WorkflowGraph, node: WorkflowGraphNode) {
  if (!Array.isArray(graph.nodes)) {
    graph.nodes = []
  }
  graph.nodes.push(node)
}

/** 是否可创建副本：开始、结束、循环不能复制 */
export function isGraphNodeDuplicable(type?: string) {
  return !!type && type !== AiWorkflowNodeTypeEnum.START && type !== AiWorkflowNodeTypeEnum.END && type !== AiWorkflowNodeTypeEnum.LOOP
}

/** 创建副本：复制名称与配置，放在原节点右下方、同一循环体内，不复制连线 */
export function duplicateGraphNode(graph: WorkflowGraph, source: WorkflowGraphNode): WorkflowGraphNode {
  const node: WorkflowGraphNode = {
    id: nextSequenceId(source.type, (graph.nodes || []).map(item => item.id)),
    type: source.type,
    position: { x: (source.position?.x ?? 0) + 40, y: (source.position?.y ?? 0) + 40 },
    data: JSON.parse(JSON.stringify({
      ...(typeof source.data?.name === 'string' && source.data.name.trim() ? { name: source.data.name.trim() } : {}),
      config: source.data?.config ?? {},
    })),
  }
  if (source.parentNode) {
    node.parentNode = source.parentNode
  }
  addGraphNode(graph, node)
  return node
}

/** 是否按出口路由的节点：条件分支、意图识别，每个出口只能连一条线，对应后端 AiWorkflowRunGraph#isRouteNode */
export function isWorkflowRouteNode(type?: string) {
  return type === AiWorkflowNodeTypeEnum.CONDITION || type === AiWorkflowNodeTypeEnum.INTENT
}

/** 路由节点的出口：条件分支为各分支 + 默认，意图识别为各意图 + 其它意图；其它节点为空 */
export function getRouteHandles(node?: WorkflowGraphNode) {
  const config = node?.data?.config
  if (node?.type === AiWorkflowNodeTypeEnum.CONDITION) {
    const cases = Array.isArray(config?.cases) ? config.cases : []
    return [
      ...cases.map((item: { id?: string }, index: number) => ({
        label: `分支 ${index + 1}（${item?.id}）`,
        value: `case:${item?.id}`,
      })),
      { label: '默认', value: WORKFLOW_CONDITION_DEFAULT_HANDLE },
    ]
  }
  if (node?.type === AiWorkflowNodeTypeEnum.INTENT) {
    const intents = Array.isArray(config?.intents) ? config.intents : []
    return [
      ...intents.map((item: { id?: string, name?: string }, index: number) => ({
        label: (typeof item?.name === 'string' && item.name.trim()) || `意图 ${index + 1}`,
        value: `case:${item?.id}`,
      })),
      { label: '其它意图', value: WORKFLOW_CONDITION_DEFAULT_HANDLE },
    ]
  }
  return []
}

/** 删除路由节点已不存在的出口上的连线：删除分支、意图后调用 */
export function removeStaleRouteEdges(graph: WorkflowGraph, nodeId: string) {
  const node = findGraphNode(graph, nodeId)
  if (!node || !isWorkflowRouteNode(node.type) || !graph.edges) {
    return
  }
  const handles = new Set(getRouteHandles(node).map(item => item.value))
  graph.edges = graph.edges.filter(edge => edge.source !== nodeId || !edge.sourceHandle || handles.has(edge.sourceHandle))
}

/** 获取出口名称：条件分支、意图识别的出口 */
export function getGraphHandleLabel(graph: WorkflowGraph, edge: WorkflowGraphEdge) {
  if (!edge.sourceHandle) {
    return ''
  }
  const source = findGraphNode(graph, edge.source)
  return getRouteHandles(source).find(item => item.value === edge.sourceHandle)?.label || edge.sourceHandle
}

/** 校验连线；返回空字符串表示可以连接。只做明确非法的提前拦截，分叉、汇合等由后端完整校验 */
function validateGraphEdge(graph: WorkflowGraph, sourceId: string, targetId: string, sourceHandle?: string) {
  const source = findGraphNode(graph, sourceId)
  const target = findGraphNode(graph, targetId)
  if (!source || !target) {
    return '请选择起点和终点节点'
  }
  if (sourceId === targetId) {
    return '不能连接节点自身'
  }
  if (source.type === AiWorkflowNodeTypeEnum.END) {
    return '结束节点不能有出边'
  }
  if (target.type === AiWorkflowNodeTypeEnum.START) {
    return '开始节点不能有入边'
  }
  if ((source.parentNode || '') !== (target.parentNode || '')) {
    return '循环体内的节点只能与同一循环内的节点连线'
  }
  const edges = graph.edges || []
  if (isWorkflowRouteNode(source.type)) {
    const name = getNodeTypeTitle(source.type)
    if (!sourceHandle) {
      return `请选择${name}的出口`
    }
    return edges.some(edge => edge.source === sourceId && edge.sourceHandle === sourceHandle)
      ? `${name}的每个出口只能连一条线`
      : ''
  }
  return edges.some(edge => edge.source === sourceId && edge.target === targetId && !edge.sourceHandle)
    ? '这两个节点之间已有连线'
    : ''
}

/** 添加连线：编号使用 edge_N；校验不通过时返回原因 */
export function addGraphEdge(graph: WorkflowGraph, sourceId: string, targetId: string, sourceHandle?: string) {
  const error = validateGraphEdge(graph, sourceId, targetId, sourceHandle)
  if (error) {
    return error
  }
  if (!Array.isArray(graph.edges)) {
    graph.edges = []
  }
  const source = findGraphNode(graph, sourceId)
  const edge: WorkflowGraphEdge = {
    id: nextSequenceId('edge', graph.edges.map(item => item.id)),
    source: sourceId,
    target: targetId,
  }
  if (isWorkflowRouteNode(source?.type) && sourceHandle) {
    edge.sourceHandle = sourceHandle
  }
  graph.edges.push(edge)
  return ''
}

/** 路由节点第一个未连线的出口；全部已连线时返回空 */
export function getFreeRouteHandle(graph: WorkflowGraph, node: WorkflowGraphNode) {
  const used = new Set((graph.edges || []).filter(edge => edge.source === node.id).map(edge => edge.sourceHandle))
  return getRouteHandles(node).find(item => !used.has(item.value))?.value
}

/** 删除连线 */
export function removeGraphEdge(graph: WorkflowGraph, edge: WorkflowGraphEdge) {
  if (graph.edges) {
    graph.edges = graph.edges.filter(item => item !== edge)
  }
}

/** 删除节点及其连线；删除循环时连同循环体内的节点 */
export function removeGraphNode(graph: WorkflowGraph, nodeId: string) {
  const ids = new Set([nodeId])
  let added = true
  while (added) {
    added = false
    for (const node of graph.nodes || []) {
      if (node.parentNode && ids.has(node.parentNode) && !ids.has(node.id)) {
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
    const siblings = nodes.filter(node => parentId ? node.parentNode === parentId : (!node.parentNode || !nodeIds.has(node.parentNode)))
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

/** JS 代码节点的输出字段：取最后一个 return { ... } 的第一层字段名，只用于提示 */
function getCodeOutputFields(code?: string): string[] {
  const pattern = /return\s*\{([^{}]*)\}/g
  let body = ''
  let match = pattern.exec(String(code || ''))
  while (match) {
    body = match[1]
    match = pattern.exec(String(code || ''))
  }
  const fields = new Set<string>()
  body.split(',').forEach((part) => {
    const fieldMatch = /^\s*['"]?([A-Z_$][\w$]*)['"]?\s*(?::|$)/i.exec(part)
    if (fieldMatch) {
      fields.add(fieldMatch[1])
    }
  })
  return Array.from(fields)
}

/** 取名称列表中非空的名称 */
function getNames(list: unknown): string[] {
  return (Array.isArray(list) ? list : [])
    .map(item => typeof item?.name === 'string' ? item.name.trim() : '')
    .filter(Boolean)
}

/** 节点可被引用的输出字段 */
function getNodeOutputFields(node: WorkflowGraphNode, insideLoop: boolean): string[] {
  const config = node.data?.config || {}
  switch (node.type) {
    case AiWorkflowNodeTypeEnum.START:
      return getNames(config.parameters)
    case AiWorkflowNodeTypeEnum.TEMPLATE:
      return [WORKFLOW_TEMPLATE_OUTPUT_KEY]
    case AiWorkflowNodeTypeEnum.CODE:
      return getCodeOutputFields(config.code)
    case AiWorkflowNodeTypeEnum.LOOP:
      return insideLoop ? WORKFLOW_LOOP_ITEM_FIELDS : [...getNames(config.outputs), 'count']
    case AiWorkflowNodeTypeEnum.CONFIRM:
      return [...getNames(config.fields), 'confirmUserId', 'confirmTime']
    case AiWorkflowNodeTypeEnum.LLM:
    case AiWorkflowNodeTypeEnum.AGENT:
      return [...WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS[node.type], ...getStructuredOutputFields(config)]
    default:
      return WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS[node.type] || []
  }
}

/**
 * 节点可插入的引用 {{节点编号.字段}}：取沿连线逆向可达的上游节点
 *
 * 循环体内的节点另含所在循环（item、index）与循环之前的节点；循环节点另含体内节点和自身的 item、index（用于输出）
 */
export function getGraphReferences(graph: WorkflowGraph, nodeId: string): Array<{ label: string, value: string }> {
  const current = findGraphNode(graph, nodeId)
  if (!current) {
    return []
  }
  const edges = graph.edges || []
  const visited = new Set<string>()
  const collect = (id: string) => {
    const queue = [id]
    while (queue.length > 0) {
      const target = queue.shift()
      edges.forEach((edge) => {
        if (edge.target === target && !visited.has(edge.source)) {
          visited.add(edge.source)
          queue.push(edge.source)
        }
      })
    }
  }
  collect(nodeId)
  if (current.parentNode) {
    visited.add(current.parentNode)
    collect(current.parentNode)
  } else if (current.type === AiWorkflowNodeTypeEnum.LOOP) {
    (graph.nodes || []).filter(node => node.parentNode === nodeId).forEach(node => visited.add(node.id))
  }
  if (current.type === AiWorkflowNodeTypeEnum.LOOP) {
    visited.add(nodeId)
  } else {
    visited.delete(nodeId)
  }
  const result: Array<{ label: string, value: string }> = []
  for (const node of graph.nodes || []) {
    if (!visited.has(node.id)) {
      continue
    }
    const insideLoop = node.type === AiWorkflowNodeTypeEnum.LOOP && (current.parentNode === node.id || current.id === node.id)
    for (const field of getNodeOutputFields(node, insideLoop)) {
      const value = `{{${node.id}.${field}}}`
      result.push({ label: `${getGraphNodeLabel(node)} / ${field}`, value })
    }
  }
  return result
}

/**
 * 节点卡片上的配置摘要
 *
 * @param getName 获取引用资源的名称；查不到时显示类型 + 编号
 */
export function getGraphNodeSummary(
  node: WorkflowGraphNode,
  getName?: (key: keyof AiWorkflowResourceNames, id: unknown) => string | undefined,
): string[] {
  const config = node.data?.config
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    return ['缺少 data.config，请在配置 JSON 中补齐']
  }
  const resource = (key: keyof AiWorkflowResourceNames, label: string, id: unknown) => getName?.(key, id) || `${label} #${id}`
  const resources = [
    ...(config.modelId ? [resource('models', '模型', config.modelId)] : []),
    ...(config.knowledgeId ? [resource('knowledges', '知识库', config.knowledgeId)] : []),
    ...(config.agentId ? [resource('agents', 'Agent', config.agentId)] : []),
  ] // 大模型、意图识别、多媒体节点的模型，知识检索的知识库，Agent 节点的 Agent
  return [...resources, ...getGraphNodeConfigSummary(node.type, config, resource)]
}

/** 节点配置摘要：模型、知识库、Agent 之外的部分 */
function getGraphNodeConfigSummary(
  type: string,
  config: Record<string, any>,
  resource: (key: keyof AiWorkflowResourceNames, label: string, id: unknown) => string,
): string[] {
  const text = (value: unknown, max = 40) => String(value ?? '').slice(0, max)
  switch (type) {
    case AiWorkflowNodeTypeEnum.START: {
      const names = getNames(config.parameters)
      return [names.length > 0 ? `参数：${names.join('、')}` : '无参数']
    }
    case AiWorkflowNodeTypeEnum.TEMPLATE:
      return [config.template ? `模板：${text(config.template)}` : '未填写模板']
    case AiWorkflowNodeTypeEnum.END: {
      const names = getNames(config.outputs)
      return [names.length > 0 ? `输出：${names.join('、')}` : '未配置输出']
    }
    case AiWorkflowNodeTypeEnum.LLM:
      return [
        config.userPrompt ? `提示词：${text(config.userPrompt)}` : '未填写用户提示词',
        ...(config.structuredOutput?.enabled ? ['结构化输出：已开启'] : []),
      ]
    case AiWorkflowNodeTypeEnum.CONDITION:
      return [`${Array.isArray(config.cases) ? config.cases.length : 0} 个分支 + 默认`]
    case AiWorkflowNodeTypeEnum.INTENT:
      return [`${Array.isArray(config.intents) ? config.intents.length : 0} 个意图 + 其它意图`]
    case AiWorkflowNodeTypeEnum.HTTP:
      return [`${config.method || 'GET'} ${config.url || '未填写 URL'}`]
    case AiWorkflowNodeTypeEnum.MCP:
      return [config.mcpId ? `${resource('mcps', 'MCP', config.mcpId)}：${config.toolName || '未选择工具'}` : '未选择 MCP 服务']
    case AiWorkflowNodeTypeEnum.TOOL:
      return [config.toolId ? resource('tools', '工具', config.toolId) : '未选择工具']
    case AiWorkflowNodeTypeEnum.CHANNEL:
      return [config.channelId ? `${resource('channels', '渠道', config.channelId)}：${text(config.title || config.content || '未填写内容')}` : '未选择消息渠道']
    default:
      return WORKFLOW_FORM_NODE_TYPES.includes(type) ? [] : ['配置请在 JSON 中编辑']
  }
}

/** 保存、调试前的基础校验；引用、连线等完整校验由后端负责。通过时返回空 */
export function validateWorkflowGraph(graph?: WorkflowGraph): string | undefined {
  const nodes = graph?.nodes || []
  const countOf = (type: string) => nodes.filter(node => node.type === type).length
  if (countOf(AiWorkflowNodeTypeEnum.START) !== 1) {
    return '必须有且只有一个开始节点'
  }
  if (countOf(AiWorkflowNodeTypeEnum.END) !== 1) {
    return '必须有且只有一个结束节点'
  }
  for (const node of nodes) {
    const config = node.data?.config
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      return `节点(${node.id})缺少 data.config 配置对象`
    }
    if (node.type === AiWorkflowNodeTypeEnum.START) {
      const names = (Array.isArray(config.parameters) ? config.parameters : [])
        .map((item: WorkflowStartParameter) => typeof item?.name === 'string' ? item.name.trim() : '')
      if (names.some((name: string) => !name)) {
        return '开始节点的参数名不能为空'
      }
      const invalid = names.find((name: string) => !WORKFLOW_START_PARAMETER_NAME_PATTERN.test(name))
      if (invalid) {
        return `开始节点的参数名(${invalid})只能包含字母、数字、下划线、中划线`
      }
      const duplicate = names.find((name: string, index: number) => names.indexOf(name) !== index)
      if (duplicate) {
        return `开始节点的参数名(${duplicate})重复`
      }
    } else if (node.type === AiWorkflowNodeTypeEnum.TEMPLATE) {
      if (!String(config.template ?? '').trim()) {
        return `模板节点(${node.id})的模板内容不能为空`
      }
    } else if (node.type === AiWorkflowNodeTypeEnum.END) {
      const outputs: WorkflowNameValue[] = Array.isArray(config.outputs) ? config.outputs : []
      if (outputs.length === 0) {
        return '结束节点至少需要一个输出'
      }
      if (outputs.some(item => !String(item?.name ?? '').trim())) {
        return '结束节点的输出名称不能为空'
      }
    } else {
      const error = validateWorkflowExtraNode(node, config)
      if (error) {
        return error
      }
    }
  }
  return undefined
}

/** 结构化输出、MCP 调用、工具执行、意图识别、渠道消息的保存前校验：只校验必填 */
function validateWorkflowExtraNode(node: WorkflowGraphNode, config: Record<string, any>): string | undefined {
  const label = `${getNodeTypeTitle(node.type)}节点(${node.id})`
  if (node.type === AiWorkflowNodeTypeEnum.LLM || node.type === AiWorkflowNodeTypeEnum.AGENT) {
    if (config.structuredOutput?.enabled) {
      const error = validateWorkflowStructuredSchema(config.structuredOutput.schema)
      return error ? `${label}结构化输出的 ${error}` : undefined
    }
    return undefined
  }
  if (node.type === AiWorkflowNodeTypeEnum.MCP) {
    if (!config.mcpId) {
      return `${label}未选择 MCP 服务`
    }
    if (!config.toolName) {
      return `${label}未选择工具`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.TOOL) {
    if (!config.toolId) {
      return `${label}未选择工具`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.CHANNEL) {
    if (!config.channelId) {
      return `${label}未选择消息渠道`
    }
    if (!String(config.content ?? '').trim()) {
      return `${label}的消息内容不能为空`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.INTENT) {
    if (!config.modelId) {
      return `${label}未选择模型`
    }
    if (!String(config.query ?? '').trim()) {
      return `${label}的识别内容不能为空`
    }
    const names = getNames(config.intents)
    const intents = Array.isArray(config.intents) ? config.intents : []
    if (intents.length === 0) {
      return `${label}至少需要一个意图`
    }
    if (names.length !== intents.length) {
      return `${label}存在未填写名称的意图`
    }
    if (new Set(names).size !== names.length) {
      return `${label}的意图名称不能重复`
    }
  } else {
    return undefined
  }
  const args = Array.isArray(config.arguments) ? config.arguments : []
  return getNames(args).length !== args.length ? `${label}存在未填写名称的入参` : undefined
}

/** 结构化编辑上下文：由 graph-editor 提供，子组件只通过它修改图 */
export interface WorkflowGraphEditorContext {
  setName: (nodeId: string, value: string) => void // 修改节点自定义名称；为空时删除
  setConfig: (nodeId: string, key: string, value: unknown) => void // 修改 data.config 的单个字段
  replaceConfig: (nodeId: string, config: Record<string, any>) => void // 整体替换 data.config，用于配置 JSON 编辑
  addItem: (nodeId: string, key: string, item: Record<string, any>) => void // 向 data.config 的列表追加一项
  setItem: (nodeId: string, key: string, index: number, field: string, value: unknown) => void // 修改列表项的单个字段
  removeItem: (nodeId: string, key: string, index: number) => void // 删除列表项
  setResourceName: (key: keyof AiWorkflowResourceNames, id: unknown, name?: string) => void // 记录选中资源的名称，只用于摘要显示，不写入图
}

export const WORKFLOW_GRAPH_EDITOR_KEY: InjectionKey<WorkflowGraphEditorContext> = Symbol('workflowGraphEditor')

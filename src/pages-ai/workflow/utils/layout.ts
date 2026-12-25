import type { WorkflowGraph, WorkflowGraphEdge, WorkflowGraphNode } from './graph'

import { AiWorkflowNodeTypeEnum } from '@/utils/constants'

import { WORKFLOW_LOOP_BODY_OFFSET } from './graph'

const NODE_SIZE = { width: 240, height: 96 } // 移动端量不到 PC 画布上的卡片尺寸，按卡片默认尺寸排版
const LOOP_DEFAULT_SIZE = { width: 560, height: 260 } // 循环容器的默认尺寸
const COLUMN_GAP = 90 // 列间距
const ROW_GAP = 36 // 同一列内节点的间距
const ORIGIN = { x: 80, y: 320 } // 顶层节点：第一列的横坐标、各列垂直居中的轴线
const LOOP_PADDING = 30 // 循环容器右侧、底部的留白

/** 节点的宽高：已保存的循环容器宽高优先，否则用默认尺寸 */
function sizeOf(node: WorkflowGraphNode) {
  const fallback = node.type === AiWorkflowNodeTypeEnum.LOOP ? LOOP_DEFAULT_SIZE : NODE_SIZE
  return {
    width: typeof node.width === 'number' && node.width > 0 ? node.width : fallback.width,
    height: typeof node.height === 'number' && node.height > 0 ? node.height : fallback.height,
  }
}

/** 一组节点（顶层，或同一个循环体内）分层排版，返回各节点的位置与整体的宽高；origin 为左上角 */
function layoutGroup(
  nodes: Array<{ node: WorkflowGraphNode, width: number, height: number }>,
  edges: WorkflowGraphEdge[],
  origin: { x: number, y: number },
  center: boolean,
) {
  const ids = new Set(nodes.map(item => item.node.id))
  const incoming = new Map<string, string[]>()
  edges.forEach((edge) => {
    if (edge.source !== edge.target && ids.has(edge.source) && ids.has(edge.target)) {
      incoming.set(edge.target, [...(incoming.get(edge.target) || []), edge.source])
    }
  })

  // 1. 分层：节点所在的列 = 最靠后的上游节点的列 + 1；成环时忽略回边
  const layers = new Map<string, number>()
  const visiting = new Set<string>()
  const layerOf = (id: string): number => {
    if (layers.has(id)) {
      return layers.get(id)!
    }
    if (visiting.has(id)) {
      return -1
    }
    visiting.add(id)
    let layer = 0
    ;(incoming.get(id) || []).forEach((source) => {
      layer = Math.max(layer, layerOf(source) + 1)
    })
    visiting.delete(id)
    layers.set(id, layer)
    return layer
  }
  const columns: Array<typeof nodes> = []
  nodes.forEach((item) => {
    const layer = layerOf(item.node.id)
    columns[layer] = [...(columns[layer] || []), item]
  })

  // 2. 列内排序：按上游节点在各自列里的平均位置，相同时保持原来的上下顺序
  const orders = new Map<string, number>()
  for (let index = 0; index < columns.length; index++) {
    const column = columns[index] || []
    const weightOf = (id: string) => {
      const sources = (incoming.get(id) || []).filter(source => orders.has(source))
      return sources.length > 0
        ? sources.reduce((sum, source) => sum + orders.get(source)!, 0) / sources.length
        : Number.MAX_SAFE_INTEGER
    }
    column.sort((a, b) => weightOf(a.node.id) - weightOf(b.node.id) || (a.node.position?.y ?? 0) - (b.node.position?.y ?? 0))
    column.forEach((item, order) => orders.set(item.node.id, order))
    columns[index] = column
  }

  // 3. 定位：列从左到右依次排开；列内节点从上到下，顶层各列垂直居中，循环体内顶端对齐
  const positions = new Map<string, { x: number, y: number }>()
  let x = origin.x
  let maxHeight = 0
  columns.forEach((column) => {
    if (!column?.length) {
      return
    }
    const height = column.reduce((sum, item) => sum + item.height, 0) + ROW_GAP * (column.length - 1)
    let y = center ? origin.y - height / 2 : origin.y
    column.forEach((item) => {
      positions.set(item.node.id, { x: Math.round(x), y: Math.round(y) })
      y += item.height + ROW_GAP
    })
    x += Math.max(...column.map(item => item.width)) + COLUMN_GAP
    maxHeight = Math.max(maxHeight, height)
  })
  return {
    positions,
    width: Math.max(0, x - COLUMN_GAP - origin.x),
    height: maxHeight,
  }
}

/**
 * 自动排版：按连线方向从左到右分层，先排各循环体内的节点并得到循环容器的大小，再排顶层节点；就地修改坐标与循环容器大小
 *
 * 移动端没有画布，排版结果用于在画布打开时节点不重叠
 */
export function layoutWorkflowGraph(graph: WorkflowGraph) {
  const nodes = graph.nodes || []
  const edges = graph.edges || []
  const sizes = new Map<string, { width: number, height: number }>()

  // 1. 循环体内的节点：相对循环容器排版，容器不小于默认尺寸
  nodes.filter(node => node.type === AiWorkflowNodeTypeEnum.LOOP).forEach((loop) => {
    const children = nodes.filter(node => node.parentNode === loop.id).map(node => ({ node, ...sizeOf(node) }))
    const body = layoutGroup(children, edges, WORKFLOW_LOOP_BODY_OFFSET, false)
    children.forEach(({ node }) => {
      node.position = body.positions.get(node.id) || node.position
    })
    const size = {
      width: Math.max(LOOP_DEFAULT_SIZE.width, WORKFLOW_LOOP_BODY_OFFSET.x + body.width + LOOP_PADDING),
      height: Math.max(LOOP_DEFAULT_SIZE.height, WORKFLOW_LOOP_BODY_OFFSET.y + body.height + LOOP_PADDING),
    }
    sizes.set(loop.id, size)
    loop.width = size.width
    loop.height = size.height
    if (loop.style && typeof loop.style === 'object') {
      loop.style = { ...loop.style, width: `${size.width}px`, height: `${size.height}px` }
    }
  })

  // 2. 顶层节点：循环按排版后的容器大小参与
  const nodeIds = new Set(nodes.map(node => node.id))
  const topNodes = nodes
    .filter(node => !node.parentNode || !nodeIds.has(node.parentNode))
    .map(node => ({ node, ...sizeOf(node), ...(sizes.get(node.id) || {}) }))
  const top = layoutGroup(topNodes, edges, ORIGIN, true)
  topNodes.forEach(({ node }) => {
    node.position = top.positions.get(node.id) || node.position
  })
}

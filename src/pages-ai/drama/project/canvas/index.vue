<!-- 短剧画布页 -->
<script lang="ts" setup>
import type { DramaCanvasData, DramaCanvasDocument, DramaCanvasKind, DramaCanvasNode, DramaDirectorSavedEvent } from './canvas'
import type { AiDramaProjectDetailRespVO } from '@/api/ai/drama/project'
import type { AiModelRespVO } from '@/api/ai/model/model'

import { onBackPress, onShow, onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref, watch } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getDramaCanvas, saveDramaCanvas } from '@/api/ai/drama/canvas'
import { getDramaProjectDetailMy } from '@/api/ai/drama/project'
import { getSimpleModelList } from '@/api/ai/model/model'
import { getSelectedImageUrl } from '@/pages-ai/utils'
import { navigateBackPlus } from '@/utils'
import { AiModelTypeEnum, AiPlatformEnum, AiVideoTypeEnum, DICT_TYPE, isAiDramaRunning, isVideoModelOfType } from '@/utils/constants'
import { parseId } from '@/utils/id'

import ComposeCard from '../components/storyboard/compose-card.vue'
import {
  cloneDramaCanvasNodes,
  DRAMA_CANVAS_ADD_KINDS,
  DRAMA_CANVAS_LABELS,
  emptyDramaCanvas,
  getDramaCanvasDisplayOrder,
  getDramaConnectionIssue,
  getOrderedDramaCanvasVideos,
  groupDramaCanvasNodes,
  newDramaCanvasEdge,
  newDramaCanvasNode,
  removeDramaCanvasNodes,
} from './canvas'
import NodePopup from './modules/node-popup.vue'
import ResourceList from './modules/resource-list.vue'
import { useDramaAutoSave } from './use-auto-save'
import { useCanvasExecution } from './use-canvas-execution'

const props = defineProps<{
  id?: number | any // 项目编号
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const POLL_INTERVAL = 5000 // 生成中的轮询间隔（毫秒）

const toast = useToast()
const dialog = useDialog()
const projectId = parseId(props.id) ?? 0 // 项目编号：无效时为 0，挂载时直接返回
const detail = ref<AiDramaProjectDetailRespVO>()
const doc = ref<DramaCanvasDocument>(emptyDramaCanvas()) // 画布文档
const revision = ref(0) // 修订号：0 表示还没有保存过
const savedJson = ref('') // 上次保存（或加载）的文档，用于判断是否有未保存的修改
const loading = ref(false)
const loaded = ref(false)
const saving = ref(false)
const modeIndex = ref(0) // 0 工作流、1 资源关系
const kindFilter = ref<DramaCanvasKind | 'all'>('all')
const selectMode = ref(false) // 多选
const selectedIds = ref<string[]>([]) // 多选的节点
const editingId = ref('')
const addVisible = ref(false)
const moreVisible = ref(false)
const composeRef = ref<InstanceType<typeof ComposeCard>>()
const imageModels = ref<AiModelRespVO[]>([])
const videoModels = ref<AiModelRespVO[]>([])
const voiceModels = ref<AiModelRespVO[]>([])

const docJson = computed(() => JSON.stringify(doc.value))
const dirty = computed(() => loaded.value && docJson.value !== savedJson.value)

/** 自动保存：默认关闭，勾选后编辑停顿时保存；失败后暂停，手动保存成功后恢复 */
const autoSave = useDramaAutoSave({
  storageKey: 'ai1-drama-canvas-auto-save',
  snapshot: () => docJson.value,
  dirty,
  saving,
  ready: () => loaded.value && !loading.value && !saving.value,
  save: persist,
})
const { enabled: autoSaveEnabled, paused: autoSavePaused } = autoSave
const editingNode = computed(() => doc.value.nodes.find(item => item.id === editingId.value))
const saveStatus = computed(() => {
  if (saving.value) {
    return '保存中…'
  }
  if (autoSavePaused.value && dirty.value) {
    return '自动保存失败，已暂停，请检查后手动保存'
  }
  if (dirty.value) {
    return '有未保存的修改'
  }
  return revision.value ? `已保存 · 修订 ${revision.value}` : '尚未保存'
})

// ========== 项目详情：生成中轮询 ==========

const running = computed(() => {
  const data = detail.value
  if (!data) {
    return false
  }
  return isAiDramaRunning(data.project.composeStatus)
    || data.storyboards.some(item => isAiDramaRunning(item.videoStatus))
    || data.locations.some(item => isAiDramaRunning(item.status))
    || data.visualAssets.some(item => !item.parentId && isAiDramaRunning(item.status))
    || data.characters.some(item => item.appearances.some(appearance => isAiDramaRunning(appearance.status)))
})
let timer: ReturnType<typeof setInterval> | undefined

/** 刷新项目详情 */
async function refreshDetail() {
  detail.value = await getDramaProjectDetailMy(projectId)
}

watch(running, (value) => {
  if (timer) {
    clearInterval(timer)
    timer = undefined
  }
  if (value) {
    timer = setInterval(() => refreshDetail().catch(() => undefined), POLL_INTERVAL)
  }
})

// ========== 文档：加载、保存 ==========

/** 等待保存结束 */
async function waitSaved() {
  while (saving.value) {
    await new Promise(resolve => setTimeout(resolve, 100))
  }
}

let generation = 0 // 加载代次：重新加载后，旧的保存回包不写入修订号与保存基线

/** 加载画布 */
async function loadCanvas() {
  const current = ++generation
  autoSave.cancel()
  loading.value = true
  try {
    await waitSaved()
    const data = await getDramaCanvas<DramaCanvasDocument>(projectId)
    if (current !== generation) {
      return
    }
    revision.value = data.revision
    doc.value = data.document || emptyDramaCanvas()
    savedJson.value = JSON.stringify(doc.value)
    autoSave.reset()
    editingId.value = ''
    selectedIds.value = []
    loaded.value = true
  } finally {
    if (current === generation) {
      loading.value = false
    }
  }
}

/**
 * 保存画布：修订号不一致时后端拒绝，需重新加载；
 * 依次进行，避免以同一修订号重复提交；只保存当前代次已加载成功的文档
 */
async function persist() {
  const current = generation
  await waitSaved()
  if (current !== generation || loading.value || !loaded.value) {
    return false
  }
  saving.value = true
  try {
    const json = JSON.stringify(doc.value)
    const nextRevision = await saveDramaCanvas({ projectId, revision: revision.value, document: JSON.parse(json) })
    if (current === generation) {
      revision.value = nextRevision
      savedJson.value = json
    }
    return true
  } catch {
    return false
  } finally {
    saving.value = false
  }
}

/** 保存画布 */
async function handleSave() {
  if (await persist()) {
    toast.success('画布已保存')
    autoSave.resume()
  }
}

/** 重新加载画布 */
async function handleReload() {
  if (dirty.value) {
    try {
      await dialog.confirm({ title: '提示', msg: '重新加载会丢弃未保存的修改，确认继续？' })
    } catch {
      return
    }
  }
  loaded.value = false
  await Promise.all([loadCanvas(), refreshDetail()])
}

/** 离开画布：开启自动保存时先保存，保存成功后直接离开；仍有未保存的修改时确认 */
async function confirmLeave() {
  if (loaded.value && dirty.value && autoSaveEnabled.value) {
    await autoSave.flush()
  }
  if (!dirty.value) {
    return true
  }
  try {
    await dialog.confirm({ title: '提示', msg: '画布有未保存的修改，确认离开？' })
    return true
  } catch {
    return false
  }
}

/** 返回上一页 */
async function handleBack() {
  if (await confirmLeave()) {
    navigateBackPlus(`/pages-ai/drama/project/index?id=${projectId}`)
  }
}

/** 返回分步：上一页是该项目的分步页时返回，否则（从空白画布新建进入）打开分步页 */
async function handleBackToSteps() {
  if (!(await confirmLeave())) {
    return
  }
  const pages = getCurrentPages()
  const previous = pages[pages.length - 2] as any
  const previousRoute = String(previous?.route || previous?.$page?.route || '').replace(/^\//, '')
  const previousId = (previous?.options || previous?.$page?.options)?.id
  if (previousRoute === 'pages-ai/drama/project/index' && parseId(previousId) === projectId) {
    navigateBackPlus()
  } else {
    uni.redirectTo({ url: `/pages-ai/drama/project/index?id=${projectId}` })
  }
}

// ========== 节点列表 ==========

const groups = computed(() => doc.value.nodes.filter(item => item.kind === 'group'))
const orderedNodes = computed(() => getDramaCanvasDisplayOrder(doc.value))
const visibleNodes = computed(() => kindFilter.value === 'all'
  ? orderedNodes.value
  : orderedNodes.value.filter(item => item.kind === kindFilter.value))
const kindFilters = computed(() => [
  { label: '全部', value: 'all' as const, count: orderedNodes.value.length },
  ...DRAMA_CANVAS_ADD_KINDS
    .map(kind => ({ label: DRAMA_CANVAS_LABELS[kind], value: kind, count: doc.value.nodes.filter(item => item.kind === kind).length }))
    .filter(item => item.count),
])

/** 按编号拼接节点名称 */
function getNodeNames(ids: string[]) {
  return ids
    .map(id => doc.value.nodes.find(item => item.id === id))
    .filter(Boolean)
    .map(item => item!.data.title)
    .join('、')
}

/** 获取节点的输入节点名称 */
function getInputNames(node: DramaCanvasNode) {
  return getNodeNames(doc.value.edges.filter(edge => edge.target === node.id).map(edge => edge.source))
}

/** 获取节点的下游节点名称 */
function getOutputNames(node: DramaCanvasNode) {
  return getNodeNames(doc.value.edges.filter(edge => edge.source === node.id).map(edge => edge.target))
}

/** 获取节点的内容摘要 */
function getSummary(node: DramaCanvasNode) {
  if (node.kind === 'video') {
    return `${node.data.order ? `顺序 ${node.data.order} · ` : ''}${node.data.content || node.data.prompt || '未填写画面描述'}`
  }
  return node.data.content || node.data.prompt || '未填写内容'
}

/** 关联的业务状态：镜头按视频状态，其它按图片状态 */
function getBusinessStatus(node: DramaCanvasNode) {
  const business = node.data.business
  const data = detail.value
  if (!business || !data) {
    return undefined
  }
  if (business.type === 'character' && node.kind === 'image') {
    return data.characters.find(item => item.id === business.id)?.appearances.find(item => item.id === business.appearanceId)?.status
  }
  if (business.type === 'location') {
    return data.locations.find(item => item.id === business.id)?.status
  }
  if (business.type === 'prop') {
    return data.visualAssets.find(item => item.id === business.id)?.status
  }
  if (business.type === 'storyboard') {
    return data.storyboards.find(item => item.id === business.id)?.videoStatus
  }
  return undefined
}

/** 图片：选用的候选图，其次参考图 */
function getImageUrl(node: DramaCanvasNode) {
  const business = node.data.business
  const data = detail.value
  if (node.kind !== 'image' || !business || !data) {
    return node.kind === 'image' ? node.data.url : undefined
  }
  if (business.type === 'character') {
    const appearance = data.characters.find(item => item.id === business.id)?.appearances.find(item => item.id === business.appearanceId)
    return getSelectedImageUrl(appearance?.imageUrls, appearance?.selectedIndex) || node.data.url
  }
  if (business.type === 'location') {
    const location = data.locations.find(item => item.id === business.id)
    return getSelectedImageUrl(location?.imageUrls, location?.selectedIndex) || node.data.url
  }
  return data.visualAssets.find(item => item.id === business.id)?.imageUrl || node.data.url
}

/** 点击节点卡片：多选模式下切换选中，否则打开编辑 */
function handleCardClick(id: string) {
  if (selectMode.value) {
    toggleSelected(id)
    return
  }
  editingId.value = id
}

/** 切换多选模式并清空已选节点 */
function toggleSelectMode() {
  selectMode.value = !selectMode.value
  selectedIds.value = []
}

/** 切换节点的选中状态 */
function toggleSelected(id: string) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter(item => item !== id)
    : [...selectedIds.value, id]
}

// ========== 节点、连线的编辑 ==========

/** 更新节点数据 */
function patchNode(id: string, data: Partial<DramaCanvasData>) {
  const node = doc.value.nodes.find(item => item.id === id)
  if (node) {
    Object.assign(node.data, data)
  }
}

/** 添加节点：放在上次视口的中间（错开） */
function addNode(kind: DramaCanvasKind, position?: DramaCanvasNode['position']) {
  const { x, y, zoom } = doc.value.viewport || { x: 0, y: 0, zoom: 1 }
  const offset = (doc.value.nodes.length % 5) * 24
  const node = newDramaCanvasNode(kind, position || {
    x: (800 / 2 - x) / zoom - 140 + offset,
    y: (600 / 2 - y) / zoom - 120 + offset,
  })
  if (kind === 'video') {
    node.data.order = doc.value.nodes.filter(item => item.kind === 'video').length + 1
  }
  doc.value.nodes.push(node)
  return node
}

const addActions = DRAMA_CANVAS_ADD_KINDS.map(kind => ({ name: DRAMA_CANVAS_LABELS[kind], value: kind }))

/** 添加节点并打开编辑 */
function handleAddSelect({ item }: { item: { value: DramaCanvasKind } }) {
  editingId.value = addNode(item.value).id
}

/** 连接输入节点：按连线规则再校验一次 */
function handleAddInput(sourceId: string) {
  const issue = getDramaConnectionIssue(doc.value, sourceId, editingId.value)
  if (issue) {
    toast.warning(issue)
    return
  }
  doc.value.edges.push(newDramaCanvasEdge(sourceId, editingId.value))
}

/** 创建下游节点并连线：放在上游节点右侧；不满足连线规则（例如声音只能关联角色图片）时撤销 */
function handleAddDownstream(kind: DramaCanvasKind) {
  const source = doc.value.nodes.find(item => item.id === editingId.value)
  if (!source) {
    return
  }
  const node = addNode(kind, { x: source.position.x + 380, y: source.position.y })
  const issue = getDramaConnectionIssue(doc.value, source.id, node.id)
  if (issue) {
    removeDramaCanvasNodes(doc.value, [node.id])
    toast.warning(issue)
    return
  }
  doc.value.edges.push(newDramaCanvasEdge(source.id, node.id))
  editingId.value = node.id
}

/** 将选中的节点成组 */
function handleGroup() {
  if (!groupDramaCanvasNodes(doc.value, selectedIds.value)) {
    toast.warning('请选择要成组的节点')
    return
  }
  toggleSelectMode()
}

/** 复制节点 */
function handleClone(ids: string[]) {
  const nodes = cloneDramaCanvasNodes(doc.value, ids)
  toast.success(`已复制 ${nodes.length} 个节点；副本不关联原业务数据，保存到项目时新建`)
  if (selectMode.value) {
    toggleSelectMode()
  } else if (nodes.length === 1) {
    editingId.value = nodes[0].id
  }
}

/** 移除节点：只移除画布中的，不删除已保存到项目的剧本、资产、分镜 */
async function handleRemove(ids: string[]) {
  if (!ids.length) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: `确认移除 ${ids.length} 个节点？已保存到项目的数据不会删除` })
  } catch {
    return
  }
  removeDramaCanvasNodes(doc.value, ids)
  if (ids.includes(editingId.value)) {
    editingId.value = ''
  }
  if (selectMode.value) {
    toggleSelectMode()
  }
}

// ========== 执行 ==========

const execution = useCanvasExecution({
  projectId,
  detail,
  doc,
  patch: patchNode,
  persist,
  refresh: refreshDetail,
})

/** 执行节点：成功后保存画布（节点可能写入了业务编号、正文） */
async function handleRun(action: () => Promise<boolean>, successText: string) {
  if (!(await action())) {
    return
  }
  await persist()
  toast.success(successText)
}

/** 拆分分镜 */
async function handlePlan() {
  try {
    await dialog.confirm({ title: '提示', msg: '拆分分镜会先分析角色场景，再替换当前剧本的分镜，确认继续？' })
  } catch {
    return
  }
  await handleRun(() => execution.plan(editingId.value), '已拆分分镜')
}

/** 打开镜头编辑：沿用分镜与成片的单镜页 */
function handleOpenShot(storyboardId: number) {
  editingId.value = '' // 节点弹窗挂在根节点上，跳转前关闭，避免盖住下一页
  uni.navigateTo({ url: `/pages-ai/drama/project/shot/index?projectId=${projectId}&id=${storyboardId}` })
}

/** 打开 3D 导演：预演节点需已保存在画布中 */
async function handleOpenDirector(id: string) {
  if (dirty.value && !(await persist())) {
    return
  }
  const node = doc.value.nodes.find(item => item.id === id)
  if (!node) {
    return
  }
  const query = [
    `projectId=${projectId}`,
    `nodeId=${encodeURIComponent(node.id)}`,
    `title=${encodeURIComponent(node.data.title)}`,
    node.data.directorSourceId ? `sourceId=${encodeURIComponent(node.data.directorSourceId)}` : '',
  ].filter(Boolean).join('&')
  editingId.value = '' // 节点弹窗挂在根节点上，跳转前关闭，避免盖住下一页
  uni.navigateTo({ url: `/pages-ai/drama/project/director/index?${query}` })
}

/** 导演工程保存后，摘要写入预演节点的说明（画布变为未保存） */
function handleDirectorSaved(event: DramaDirectorSavedEvent) {
  if (event.projectId === projectId) {
    patchNode(event.nodeId, { content: event.summary })
  }
}

/** 按画布中视频节点的顺序合成成片 */
function handleCompose() {
  const storyboardIds = getOrderedDramaCanvasVideos(doc.value)
    .map(item => item.data.business?.id)
    .filter((id): id is number => !!id)
  if (!storyboardIds.length) {
    toast.warning('画布中还没有保存到项目的视频节点')
    return
  }
  composeRef.value?.open(storyboardIds)
}

const moreActions = [
  { name: '按画布顺序合成成片', value: 'compose' },
  { name: '重新加载画布', value: 'reload' },
  { name: '返回分步', value: 'steps' },
]

/** 处理更多操作菜单 */
function handleMore({ item }: { item: { value: string } }) {
  if (item.value === 'compose') {
    handleCompose()
  } else if (item.value === 'reload') {
    return handleReload()
  } else {
    handleBackToSteps()
  }
}

/** 加载模型：绘画模型不含 Midjourney，视频只含生成类模型 */
async function loadModels() {
  const [image, video, voice] = await Promise.all([
    getSimpleModelList(AiModelTypeEnum.IMAGE),
    getSimpleModelList(AiModelTypeEnum.VIDEO),
    getSimpleModelList(AiModelTypeEnum.VOICE),
  ])
  imageModels.value = image.filter(item => item.platform !== AiPlatformEnum.MIDJOURNEY)
  videoModels.value = video.filter(item => isVideoModelOfType(AiVideoTypeEnum.GENERATE, item.platform, item.model))
  voiceModels.value = voice
}

let shown = false // 从镜头页、3D 导演返回时刷新项目详情

/** 系统返回（App 物理键、导航栏返回）：有未保存的修改时走同一个离开确认 */
onBackPress((options) => {
  if (options.from === 'navigateBack' || !dirty.value) {
    return false
  }
  handleBack()
  return true
})

/** 初始化 */
onShow(() => {
  if (shown && loaded.value) {
    refreshDetail().catch(() => undefined)
  }
  shown = true
})

/** 初始化 */
onMounted(async () => {
  if (!projectId) {
    return navigateBackPlus('/pages-ai/drama/index')
  }
  uni.$on('ai1:drama:director-saved', handleDirectorSaved)
  await Promise.all([refreshDetail(), loadCanvas()])
  loadModels()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:drama:director-saved', handleDirectorSaved)
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <wd-icon name="more" size="40rpx" color="#333" @click="moreVisible = true" />
        </view>
      </template>
      <template #title>
        <view class="mx-auto max-w-280rpx truncate">
          {{ detail ? `画布 · ${detail.project.name}` : '画布' }}
        </view>
      </template>
    </wd-navbar>

    <!-- 工作流 / 资源关系 -->
    <view class="bg-white">
      <wd-tabs v-model="modeIndex" shrink>
        <wd-tab title="工作流" />
        <wd-tab title="资源关系" />
      </wd-tabs>
    </view>
    <view v-if="running" class="bg-[#f0f7ff] px-24rpx py-12rpx text-24rpx text-[#1677ff]">
      生成中，每 5 秒自动刷新
    </view>

    <view v-if="!loaded || !detail" class="flex justify-center py-80rpx">
      <wd-loading />
    </view>

    <!-- 工作流：节点列表 -->
    <view v-else-if="modeIndex === 0" class="pb-200rpx">
      <view class="flex items-center justify-between gap-16rpx px-24rpx py-16rpx text-24rpx">
        <text class="min-w-0 flex-1" :class="autoSavePaused && dirty ? 'text-[#f5222d]' : dirty ? 'text-[#fa8c16]' : 'text-[#999]'">
          {{ saveStatus }}
        </text>
        <wd-checkbox v-model="autoSaveEnabled" size="small">
          自动保存
        </wd-checkbox>
        <text class="text-[#1677ff]" @click="toggleSelectMode">{{ selectMode ? '取消多选' : '多选' }}</text>
      </view>

      <!-- 种类筛选 -->
      <scroll-view scroll-x class="whitespace-nowrap px-24rpx">
        <view
          v-for="item in kindFilters"
          :key="item.value"
          class="mr-12rpx inline-block rounded-full px-24rpx py-8rpx text-24rpx"
          :class="kindFilter === item.value ? 'bg-[#1677ff] text-white' : 'bg-white text-[#666]'"
          @click="kindFilter = item.value"
        >
          {{ item.label }} {{ item.count }}
        </view>
      </scroll-view>

      <!-- 分组 -->
      <view v-if="groups.length && kindFilter === 'all'" class="mx-24rpx mt-16rpx">
        <view
          v-for="group in groups"
          :key="group.id"
          class="mb-12rpx flex items-center gap-12rpx rounded-16rpx bg-white px-24rpx py-20rpx"
          @click="handleCardClick(group.id)"
        >
          <wd-checkbox v-if="selectMode" :model-value="selectedIds.includes(group.id)" @click.stop="toggleSelected(group.id)" />
          <wd-tag type="warning" variant="plain">
            分组
          </wd-tag>
          <text class="min-w-0 flex-1 truncate text-28rpx text-[#333]">{{ group.data.title }}</text>
          <text class="text-24rpx text-[#999]">{{ doc.nodes.filter(item => item.parentId === group.id).length }} 个节点</text>
        </view>
      </view>

      <view v-if="!visibleNodes.length" class="py-80rpx text-center text-26rpx text-[#999]">
        {{ doc.nodes.length ? '没有该种节点' : '画布还是空的，点击下方「添加节点」开始' }}
      </view>

      <!-- 节点卡片：按连线顺序，上游在前 -->
      <view
        v-for="node in visibleNodes"
        :key="node.id"
        class="mx-24rpx mt-16rpx rounded-16rpx bg-white p-24rpx"
        :class="selectedIds.includes(node.id) ? 'border-2rpx border-[#1677ff] border-solid' : ''"
        @click="handleCardClick(node.id)"
      >
        <view class="flex items-center gap-12rpx">
          <wd-checkbox v-if="selectMode" :model-value="selectedIds.includes(node.id)" @click.stop="toggleSelected(node.id)" />
          <wd-tag type="primary" variant="plain">
            {{ DRAMA_CANVAS_LABELS[node.kind] }}
          </wd-tag>
          <text class="min-w-0 flex-1 truncate text-28rpx text-[#333] font-semibold">{{ node.data.title || '未命名节点' }}</text>
          <dict-tag v-if="getBusinessStatus(node)" :type="DICT_TYPE.AI_DRAMA_STATUS" :value="getBusinessStatus(node)" />
          <text v-else-if="node.data.business" class="text-22rpx text-[#52c41a]">已保存到项目</text>
        </view>
        <view class="mt-12rpx flex gap-16rpx">
          <view v-if="getImageUrl(node)" class="h-112rpx w-112rpx shrink-0">
            <wd-img :src="getImageUrl(node)" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" />
          </view>
          <view class="min-w-0 flex-1 text-24rpx text-[#666]">
            <view class="line-clamp-2 break-all">
              {{ getSummary(node) }}
            </view>
            <view v-if="getInputNames(node)" class="mt-8rpx truncate text-[#999]">
              ← {{ getInputNames(node) }}
            </view>
            <view v-if="getOutputNames(node)" class="mt-4rpx truncate text-[#999]">
              → {{ getOutputNames(node) }}
            </view>
            <view v-if="node.parentId" class="mt-4rpx truncate text-[#fa8c16]">
              分组：{{ doc.nodes.find(item => item.id === node.parentId)?.data.title }}
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 资源关系 -->
    <ResourceList v-else :detail="detail" @refresh="refreshDetail" />

    <!-- 底部操作 -->
    <view v-if="loaded && detail && modeIndex === 0" class="yd-detail-footer">
      <view v-if="selectMode" class="yd-detail-footer-actions">
        <wd-button class="flex-1" variant="plain" :disabled="!selectedIds.length" @click="handleGroup">
          成组
        </wd-button>
        <wd-button class="flex-1" variant="plain" :disabled="!selectedIds.length" @click="handleClone(selectedIds)">
          复制
        </wd-button>
        <wd-button class="flex-1" type="danger" :disabled="!selectedIds.length" @click="handleRemove(selectedIds)">
          移除 {{ selectedIds.length || '' }}
        </wd-button>
      </view>
      <view v-else class="yd-detail-footer-actions">
        <wd-button class="flex-1" variant="plain" @click="addVisible = true">
          添加节点
        </wd-button>
        <wd-button class="flex-1" type="primary" :loading="saving" :disabled="!dirty && revision > 0" @click="handleSave">
          保存画布
        </wd-button>
      </view>
    </view>

    <!-- 节点编辑 -->
    <NodePopup
      v-if="detail"
      :node="editingNode"
      :doc="doc"
      :detail="detail"
      :image-models="imageModels"
      :video-models="videoModels"
      :voice-models="voiceModels"
      :busy="execution.busy.value"
      @close="editingId = ''"
      @patch="data => patchNode(editingId, data)"
      @sync="handleRun(() => execution.sync(editingId), '已保存到项目')"
      @generate="handleRun(() => execution.generate(editingId), '已提交生成，完成后自动刷新')"
      @plan="handlePlan"
      @select-image="index => handleRun(() => execution.selectImage(editingId, index), '已选用')"
      @remove-edge="id => doc.edges = doc.edges.filter(edge => edge.id !== id)"
      @add-input="handleAddInput"
      @add-downstream="handleAddDownstream"
      @open-node="id => editingId = id"
      @open-shot="handleOpenShot"
      @open-director="handleOpenDirector(editingId)"
      @clone="handleClone([editingId])"
      @remove="handleRemove([editingId])"
    />

    <!-- 添加节点、更多操作 -->
    <wd-action-sheet v-model="addVisible" title="添加节点" :actions="addActions" @select="handleAddSelect" />
    <wd-action-sheet v-model="moreVisible" :actions="moreActions" @select="handleMore" />

    <!-- 按画布中的镜头顺序合成 -->
    <ComposeCard v-if="detail" ref="composeRef" :detail="detail" hide-card @refresh="refreshDetail" />
  </view>
</template>

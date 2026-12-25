<!-- 短剧 3D 导演页 -->
<script lang="ts" setup>
import type {
  ActionClip,
  CameraKey,
  DirectorAction,
  DirectorDocument,
  DirectorJoint,
  DirectorKind,
  DirectorObject,
  DirectorPose,
  ObjectKey,
  Vec3,
} from './director'
import type { DramaDirectorSavedEvent } from '../canvas/canvas'

import { onBackPress, onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getDramaDirector, saveDramaDirector } from '@/api/ai/drama/canvas'
import { decodeUrlText, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'

import { newUuid } from '../canvas/canvas'
import { useDramaAutoSave } from '../canvas/use-auto-save'
import DirectorInspector from './modules/director-inspector.vue'
import DirectorPlan from './modules/director-plan.vue'
import {
  battleDirector,
  cameraAt,
  cloneDirector,
  directorKinds,
  directorMaxDuration,
  emptyDirector,
  mirrorDirectorPose,
  moveDirectorKey,
  newActionClip,
  newDirectorObject,
  objectAt,
  performanceDirector,
  resizeDirector,
  sampleDirector,
  totalFrames,
  upsertKey,
  validateDirector,
} from './director'

const props = defineProps<{
  projectId?: number | any // 项目编号
  nodeId?: string // 画布中预演节点的编号
  title?: string // 预演节点的名称，仅用于导航栏展示
  sourceId?: string // 复制来源的预演节点：首次打开时以它的工程为初稿
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const HISTORY_LIMIT = 50 // 撤销步数
const MAX_IMPORT_SIZE = 1024 * 1024 // 导入的工程上限

const toast = useToast()
const dialog = useDialog()
const projectId = parseId(props.projectId) ?? 0 // 项目编号
const nodeId = decodeUrlText(props.nodeId) // 预演节点编号
const sourceId = decodeUrlText(props.sourceId) // 复制来源节点编号
const nodeTitle = decodeUrlText(props.title) // 预演节点名称

const loading = ref(false)
const loaded = ref(false) // 工程是否已加载成功：只有加载成功的工程才能保存
const saving = ref(false)
const revision = ref(0) // 修订号：0 表示还没有保存过
const doc = ref<DirectorDocument>(emptyDirector()) // 导演工程
const savedJson = ref('') // 上次保存（或加载）的工程
const docJson = computed(() => JSON.stringify(doc.value))
const dirty = computed(() => loaded.value && docJson.value !== savedJson.value)

/** 自动保存：默认关闭，勾选后编辑停顿时保存；失败后暂停，手动保存成功后恢复 */
const autoSave = useDramaAutoSave({
  storageKey: 'ai1-drama-director-auto-save',
  snapshot: () => docJson.value,
  dirty,
  saving,
  ready: () => loaded.value && !loading.value && !saving.value,
  save: () => persist(true),
})
const { enabled: autoSaveEnabled, paused: autoSavePaused } = autoSave
const undoStack = ref<string[]>([])
const redoStack = ref<string[]>([])

const selected = ref('') // 选中的对象编号，摄影机为 camera
const selectedClip = ref('')
const joint = ref<DirectorJoint>('rightArm')
const frame = ref(0)
const playing = ref(false)
const guides = ref(true) // 辅助线：网格、关键帧路径、视野
const poseClipboard = ref<DirectorPose>() // 复制的姿态
const tabIndex = ref(0) // 0 场景、1 属性
const moreVisible = ref(false)

const end = computed(() => totalFrames(doc.value) - 1)
const object = computed(() => doc.value.objects.find(item => item.id === selected.value))
const sceneSummary = computed(() => {
  const locked = doc.value.objects.filter(item => item.locked).length
  const hidden = doc.value.objects.filter(item => !item.visible).length
  return [locked ? `${locked} 个已锁定` : '', hidden ? `${hidden} 个已隐藏` : ''].filter(Boolean).join(' · ')
}) // 场景栏底部：已锁定、已隐藏的对象数

// ========== 打开、保存 ==========

/** 加载导演工程；复制来的节点首次打开时，以来源节点的工程为初稿 */
async function loadDirector() {
  autoSave.cancel()
  loading.value = true
  loaded.value = false
  try {
    // 先等在途的保存结束，再加载：不被旧的回包覆盖修订号
    await waitSaved()
    const data = await getDramaDirector<DirectorDocument>(projectId, nodeId)
    let document = data.document
    if (!document && sourceId) {
      document = (await getDramaDirector<DirectorDocument>(projectId, sourceId)).document
    }
    revision.value = data.revision
    doc.value = document ? validateDirector(document) : emptyDirector()
    // 未保存过的（包括以来源工程为初稿的）视为有修改，保存后才写入该节点
    savedJson.value = data.document ? JSON.stringify(doc.value) : ''
    autoSave.reset()
    undoStack.value = []
    redoStack.value = []
    selected.value = ''
    frame.value = 0
    loaded.value = true
  } catch (error) {
    // 接口错误由请求层提示；工程校验未通过时提示原因
    if (error instanceof Error) {
      toast.warning(error.message)
    }
  } finally {
    loading.value = false
  }
}

/** 等待保存结束 */
async function waitSaved() {
  while (saving.value) {
    await new Promise(resolve => setTimeout(resolve, 100))
  }
}

/** 保存工程：修订号不一致时后端拒绝；手动、自动保存依次进行；以提交时的工程为保存基线 */
async function persist(silent = false) {
  // 检查与占用在同一同步段内完成：多个等待者醒来时，只有第一个能占用
  while (saving.value) {
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  if (loading.value || !loaded.value) {
    return false
  }
  saving.value = true
  try {
    const json = JSON.stringify(doc.value)
    const snapshot: DirectorDocument = JSON.parse(json)
    revision.value = await saveDramaDirector({ projectId, nodeId, revision: revision.value, document: snapshot })
    savedJson.value = json
    if (!silent) {
      toast.success('导演工程已保存')
    }
    // 摘要写入画布中的预演节点（画布变为未保存）
    uni.$emit('ai1:drama:director-saved', {
      projectId,
      nodeId,
      summary: `${snapshot.objects.length} 个场景对象 · ${snapshot.camera.keys.length} 个机位关键帧 · ${snapshot.duration} 秒 ${snapshot.aspect}`,
    } as DramaDirectorSavedEvent)
    return true
  } catch {
    return false
  } finally {
    saving.value = false
  }
}

/** 保存导演文档 */
async function handleSave() {
  if (await persist()) {
    autoSave.resume()
  }
}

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

/** 离开：开启自动保存时先保存，保存成功后直接离开；仍有未保存的修改时确认 */
async function confirmLeave() {
  stop()
  if (dirty.value && !loading.value && autoSaveEnabled.value) {
    await autoSave.flush()
  }
  if (!dirty.value) {
    return true
  }
  try {
    await dialog.confirm({ title: '提示', msg: '导演工程有未保存的修改，确认离开？' })
    return true
  } catch {
    return false
  }
}

/** 返回上一页：一般为项目画布 */
async function handleBack() {
  if (await confirmLeave()) {
    navigateBackPlus(`/pages-ai/drama/project/canvas/index?id=${projectId}`)
  }
}

// ========== 编辑：每次修改先校验，再记入撤销 ==========

/** 修改导演文档 */
function mutate(action: (next: DirectorDocument) => void) {
  if (loading.value) {
    return false
  }
  stop()
  try {
    const next = cloneDirector(doc.value)
    action(next)
    replace(validateDirector(next))
    return true
  } catch (error) {
    toast.warning(error instanceof Error ? error.message : '编辑未完成')
    return false
  }
}

/** 替换文档并记录撤销历史 */
function replace(next: DirectorDocument) {
  undoStack.value = [...undoStack.value, JSON.stringify(doc.value)].slice(-HISTORY_LIMIT)
  redoStack.value = []
  doc.value = next
}

/** 撤销或重做 */
function handleHistory(type: 'undo' | 'redo') {
  stop()
  const from = type === 'undo' ? undoStack : redoStack
  const to = type === 'undo' ? redoStack : undoStack
  const previous = from.value[from.value.length - 1]
  if (!previous) {
    return
  }
  from.value = from.value.slice(0, -1)
  to.value = [...to.value, JSON.stringify(doc.value)]
  doc.value = JSON.parse(previous)
  frame.value = Math.min(frame.value, end.value)
  if (selected.value !== 'camera' && !object.value) {
    selected.value = ''
  }
}

/** 修改选中的对象：锁定的对象不能修改 */
function mutateObject(action: (item: DirectorObject) => void) {
  return mutate((next) => {
    const item = next.objects.find(value => value.id === selected.value)
    if (item && !item.locked) {
      action(item)
    }
  })
}

/** 修改对象：锁定时只能改名称、颜色、显示、锁定 */
function patchObject(id: string, patch: Partial<DirectorObject>) {
  return mutate((next) => {
    const item = next.objects.find(value => value.id === id)
    if (!item || (item.locked && Object.keys(patch).some(key => !['locked', 'visible', 'name', 'color'].includes(key)))) {
      return
    }
    Object.assign(item, patch)
    if ('lookAtId' in patch && !patch.lookAtId) {
      delete item.lookAtId
    }
  })
}

/** 更新选中对象在当前帧的关键帧 */
function patchKey(patch: Partial<ObjectKey>) {
  return mutateObject(item => (item.keys = upsertKey(item.keys, { ...objectAt(item, frame.value), ...patch, frame: frame.value })))
}

/** 更新摄影机在当前帧的关键帧 */
function patchCamera(patch: Partial<CameraKey>) {
  return mutate(next => (next.camera.keys = upsertKey(next.camera.keys, { ...cameraAt(next, frame.value), ...patch, frame: frame.value })))
}

/** 添加关键帧：以当前帧的状态记录 */
function handleAddKey() {
  if (!selected.value) {
    toast.warning('请先选择对象或摄影机')
    return
  }
  if (selected.value === 'camera') {
    patchCamera({})
  } else {
    patchKey({})
  }
}

/** 添加场景对象 */
function handleAdd(kind: DirectorKind) {
  let id = ''
  const added = mutate((next) => {
    const item = newDirectorObject(kind, next.objects.filter(value => value.kind === kind).length)
    next.objects.push(item)
    id = item.id
  })
  if (added) {
    selected.value = id
    frame.value = 0
    tabIndex.value = 1
  }
}

/** 选择对象、摄影机：切到属性 */
function handleSelect(id: string) {
  stop()
  selected.value = id
  selectedClip.value = ''
  tabIndex.value = 1
}

/** 删除当前帧的关键帧 */
function handleDeleteKey() {
  if (!frame.value) {
    return
  }
  if (selected.value === 'camera') {
    mutate(next => (next.camera.keys = next.camera.keys.filter(key => key.frame !== frame.value)))
  } else {
    mutateObject(item => (item.keys = item.keys.filter(key => key.frame !== frame.value)))
  }
}

/** 删除对象：一并清除其它对象对它的注视、命中目标，以及相机跟随 */
function handleRemove() {
  const id = selected.value
  const removed = mutate((next) => {
    next.objects = next.objects.filter(item => item.id !== id)
    next.objects.forEach((item) => {
      if (item.lookAtId === id) {
        delete item.lookAtId
      }
      if (item.targetId === id) {
        delete item.targetId
      }
    })
    if (next.camera.follow?.objectId === id) {
      delete next.camera.follow
    }
  })
  if (removed) {
    selected.value = ''
    tabIndex.value = 0
  }
}

/** 复制选中的场景对象 */
function handleDuplicate() {
  let id = ''
  const duplicated = mutate((next) => {
    const item = next.objects.find(value => value.id === selected.value)
    if (!item) {
      return
    }
    const clone = cloneDirector(item)
    clone.id = newUuid()
    clone.name = `${item.name.slice(0, 90)} · 副本`
    clone.locked = false
    clone.keys.forEach(key => (key.position[0] += 1))
    next.objects.push(clone)
    id = clone.id
  })
  if (duplicated && id) {
    selected.value = id
  }
}

/** 俯视图拖动结束：对象写入当前帧的位置；机位、拍摄目标写入摄影机当前帧 */
function handleMove(id: string, position: Vec3) {
  if (id === 'camera') {
    patchCamera({ position })
  } else if (id === 'target') {
    patchCamera({ target: position })
  } else {
    patchKey({ position })
  }
}

/** 更新关节旋转 */
function handleJointRotation(name: DirectorJoint, rotation: Vec3) {
  if (object.value) {
    patchKey({ pose: { ...objectAt(object.value, frame.value).pose, [name]: rotation } })
  }
}

/** 复制当前帧姿态 */
function handleCopyPose() {
  if (object.value) {
    poseClipboard.value = cloneDirector(objectAt(object.value, frame.value).pose || {})
    toast.success('已复制姿态')
  }
}

/** 镜像当前帧姿态 */
function handleMirrorPose() {
  if (object.value) {
    patchKey({ pose: mirrorDirectorPose(objectAt(object.value, frame.value).pose || {}) })
  }
}

/** 移动、复制关键帧 */
function handleMoveKey(from: number, to: number, copy: boolean) {
  const id = selected.value
  const moved = mutate((next) => {
    if (id === 'camera') {
      next.camera.keys = moveDirectorKey(next.camera.keys, from, to, end.value, copy)
      return
    }
    const item = next.objects.find(value => value.id === id)
    if (item && !item.locked) {
      item.keys = moveDirectorKey(item.keys, from, to, end.value, copy)
    }
  })
  if (moved) {
    seek(to)
  }
}

// ========== 动作片段、相机跟随 ==========

/** 添加动作片段并选中 */
function handleAddClip(action: DirectorAction) {
  let id = ''
  mutateObject((item) => {
    const clip = newActionClip(item, frame.value, end.value, action)
    item.clips = [...(item.clips || []), clip].sort((a, b) => a.start - b.start)
    id = clip.id
  })
  selectedClip.value = id
}

/** 更新动作片段 */
function handlePatchClip(id: string, patch: Partial<ActionClip>) {
  mutateObject((item) => {
    item.clips = item.clips?.map(clip => (clip.id === id ? { ...clip, ...patch, id } : clip)).sort((a, b) => a.start - b.start)
  })
}

/** 删除动作片段 */
function handleRemoveClip(id: string) {
  mutateObject(item => (item.clips = item.clips?.filter(clip => clip.id !== id)))
}

/** 选中动作片段并跳到起始帧 */
function handleSelectClip(id: string) {
  selectedClip.value = id
  const clip = object.value?.clips?.find(item => item.id === id)
  if (clip) {
    seek(clip.start)
  }
}

/** 相机跟随：取消时把当前画面记为关键帧，避免机位跳变 */
function handleFollow(id: string) {
  mutate((next) => {
    if (!id) {
      const current = cameraAt(next, frame.value)
      delete next.camera.follow
      next.camera.keys = upsertKey(next.camera.keys, current)
      return
    }
    const item = next.objects.find(value => value.id === id)
    if (!item) {
      return
    }
    const position = objectAt(item, frame.value).position
    const camera = cameraAt(next, frame.value)
    next.camera.follow = {
      objectId: id,
      mode: 'aim',
      height: item.kind === 'actor' ? 1.3 : 0.5,
      offset: camera.position.map((value, i) => value - position[i]) as Vec3,
    }
  })
}

/** 更新摄影机跟随设置 */
function handlePatchFollow(patch: Record<string, any>) {
  mutate(next => next.camera.follow && Object.assign(next.camera.follow, patch))
}

// ========== 时长、画幅、示例、工程文件 ==========

/** 修改时长：缩短时保留原结束帧的姿态与机位 */
async function handleDuration() {
  let value: number
  try {
    const result = await dialog.prompt({
      title: '修改时长',
      msg: `2–${directorMaxDuration} 秒，24 fps`,
      inputValue: doc.value.duration,
      inputProps: { type: 'number', placeholder: '时长（秒）' },
      inputValidate: (input) => {
        const number = Number(input)
        return (Number.isInteger(number) && number >= 2 && number <= directorMaxDuration) || `请输入 2–${directorMaxDuration} 的整数`
      },
    })
    value = Number(result.value)
  } catch {
    return
  }
  if (value === doc.value.duration) {
    return
  }
  stop()
  replace(resizeDirector(doc.value, value))
  frame.value = Math.min(frame.value, end.value)
}

/** 替换整个工程（示例、导入）：场景中有未保存的修改时确认，替换后可撤销 */
async function handleReplace(next: DirectorDocument) {
  if (dirty.value && doc.value.objects.length) {
    try {
      await dialog.confirm({ title: '提示', msg: '当前工程有未保存的修改，替换后可通过撤销恢复，确认继续？' })
    } catch {
      return
    }
  }
  stop()
  replace(next)
  frame.value = 0
  selected.value = next.objects[0]?.id || ''
  selectedClip.value = ''
}

/** 导出工程：复制 JSON，可粘贴到 PC 端或另一预演节点导入 */
function handleExport() {
  uni.setClipboardData({
    data: JSON.stringify(doc.value, null, 2),
    success: () => toast.success('工程 JSON 已复制'),
  })
}

/** 导入工程：粘贴 JSON，校验通过后替换当前工程 */
async function handleImport() {
  let text: string
  try {
    const result = await dialog.prompt({
      title: '导入工程文件',
      msg: '粘贴导演工程 JSON（PC 端「下载工程文件」或本页「复制工程 JSON」的内容）',
      textareaProps: { placeholder: '粘贴导演工程 JSON', maxlength: -1, autoHeight: false },
      inputValidate: input => !!String(input ?? '').trim() || '请粘贴工程 JSON',
    })
    text = String(result.value ?? '')
  } catch {
    return
  }
  if (text.length > MAX_IMPORT_SIZE) {
    toast.warning('工程文件不能超过 1MB')
    return
  }
  try {
    await handleReplace(validateDirector(JSON.parse(text)))
  } catch (error) {
    toast.warning(error instanceof SyntaxError ? '不是有效的 JSON' : error instanceof Error ? error.message : '导入失败')
  }
}

const moreActions = computed(() => [
  { name: `修改时长（${doc.value.duration} 秒）`, value: 'duration' },
  { name: doc.value.aspect === '16:9' ? '切换为 9:16 竖屏' : '切换为 16:9 横屏', value: 'aspect' },
  { name: guides.value ? '隐藏辅助线' : '显示辅助线', value: 'guides' },
  { name: '载入走位示例', value: 'sample' },
  { name: '载入表演示例', value: 'performance' },
  { name: '载入攻城示例', value: 'battle' },
  { name: '清空场景', value: 'clear', disabled: !doc.value.objects.length },
  { name: '复制工程 JSON', value: 'export' },
  { name: '导入工程 JSON', value: 'import' },
  {
    name: '导出白模视频、当前帧',
    description: '需要 WebGL 与 WebCodecs，请在 PC 端操作',
    value: '',
    disabled: true,
  },
  {
    name: '参考视频动作',
    description: '需要浏览器视频姿态识别，请在 PC 端操作',
    value: '',
    disabled: true,
  },
])

/** 处理更多操作菜单 */
function handleMore({ item }: { item: { value: string } }) {
  const value = item.value
  if (value === 'duration') {
    handleDuration()
  } else if (value === 'aspect') {
    mutate(next => (next.aspect = next.aspect === '16:9' ? '9:16' : '16:9'))
  } else if (value === 'guides') {
    guides.value = !guides.value
  } else if (value === 'clear') {
    return handleReplace(emptyDirector())
  } else if (value === 'export') {
    handleExport()
  } else if (value === 'import') {
    handleImport()
  } else if (value === 'sample' || value === 'performance' || value === 'battle') {
    return handleReplace(value === 'performance' ? performanceDirector() : value === 'battle' ? battleDirector() : sampleDirector())
  }
}

// ========== 播放 ==========

let playTimer: ReturnType<typeof setInterval> | undefined

/** 停止播放 */
function stop() {
  playing.value = false
  if (playTimer) {
    clearInterval(playTimer)
    playTimer = undefined
  }
}

/** 跳到某一帧：与当前帧相同时忽略（时间轴随播放更新时不打断播放） */
function seek(value: number) {
  const next = Math.max(0, Math.min(end.value, Math.round(Number.isFinite(value) ? value : 0)))
  if (next === frame.value) {
    return
  }
  stop()
  frame.value = next
}

/** 播放或暂停 */
function handlePlay() {
  if (loading.value) {
    return
  }
  if (playing.value) {
    stop()
    return
  }
  if (frame.value >= end.value) {
    frame.value = 0
  }
  playing.value = true
  const startFrame = frame.value
  const startTime = Date.now()
  playTimer = setInterval(() => {
    frame.value = Math.min(end.value, startFrame + Math.floor(((Date.now() - startTime) / 1000) * doc.value.fps))
    if (frame.value >= end.value) {
      stop()
    }
  }, 1000 / 24)
}

/** 系统返回（App 物理键、导航栏返回）：有未保存的修改时走同一个离开确认 */
onBackPress((options) => {
  if (options.from === 'navigateBack' || !dirty.value) {
    return false
  }
  handleBack()
  return true
})

/** 初始化 */
onMounted(() => {
  if (!projectId || !nodeId) {
    toast.warning('缺少项目或预演节点')
    return navigateBackPlus(projectId ? `/pages-ai/drama/project/canvas/index?id=${projectId}` : '/pages-ai/drama/index')
  }
  loadDirector()
})

/** 页面卸载：停止播放 */
onUnload(stop)
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <wd-icon name="more" size="40rpx" color="#333" @click="loaded && (moreVisible = true)" />
        </view>
      </template>
      <template #title>
        <view class="mx-auto max-w-280rpx truncate">
          {{ `3D 导演 · ${nodeTitle || '预演'}` }}
        </view>
      </template>
    </wd-navbar>

    <!-- 加载中、加载失败 -->
    <view v-if="loading" class="flex justify-center py-80rpx">
      <wd-loading />
    </view>
    <view v-else-if="!loaded" class="px-48rpx py-120rpx text-center">
      <view class="mb-24rpx text-26rpx text-[#999]">
        导演工程加载失败
      </view>
      <wd-button size="small" @click="loadDirector">
        重新加载
      </wd-button>
    </view>

    <template v-else>
      <!-- 工具栏：撤销、重做；保存状态、自动保存、保存 -->
      <view class="flex items-center gap-20rpx bg-white px-24rpx py-12rpx text-24rpx">
        <wd-icon name="undo" size="40rpx" :color="undoStack.length ? '#333' : '#ccc'" @click="handleHistory('undo')" />
        <wd-icon name="redo" size="40rpx" :color="redoStack.length ? '#333' : '#ccc'" @click="handleHistory('redo')" />
        <text class="min-w-0 flex-1 truncate" :class="autoSavePaused && dirty ? 'text-[#f5222d]' : dirty ? 'text-[#fa8c16]' : 'text-[#999]'">
          {{ saveStatus }}
        </text>
        <wd-checkbox v-model="autoSaveEnabled" size="small">
          自动保存
        </wd-checkbox>
        <wd-button size="small" :loading="saving" :disabled="!dirty" @click="handleSave">
          保存
        </wd-button>
      </view>

      <!-- 俯视图 -->
      <view class="px-24rpx pt-16rpx">
        <DirectorPlan
          :document="doc"
          :frame="frame"
          :selected="selected"
          :guides="guides"
          :locked="playing"
          @select="handleSelect"
          @move="handleMove"
        />
      </view>

      <!-- 时间轴：播放、跳转、添加关键帧、动作标记 -->
      <view class="mx-24rpx mt-16rpx rounded-12rpx bg-white px-24rpx pt-12rpx">
        <view class="flex items-center gap-20rpx">
          <wd-icon name="double-left" size="36rpx" color="#666" @click="seek(0)" />
          <wd-icon :name="playing ? 'pause-circle-fill' : 'play-circle-fill'" size="52rpx" color="#1677ff" @click="handlePlay" />
          <wd-icon name="double-right" size="36rpx" color="#666" @click="seek(end)" />
          <text class="text-24rpx text-[#333]">{{ (frame / 24).toFixed(2) }} / {{ doc.duration.toFixed(2) }} 秒 · 第 {{ frame }} 帧</text>
          <text class="ml-auto text-26rpx" :class="selected ? 'text-[#1677ff]' : 'text-[#ccc]'" @click="handleAddKey">+ 关键帧</text>
        </view>
        <wd-slider :model-value="frame" :min="0" :max="end" popover-visible="never" @update:model-value="value => seek(Number(value))" />
        <scroll-view v-if="doc.markers?.length" scroll-x class="whitespace-nowrap pb-12rpx">
          <view
            v-for="marker in doc.markers"
            :key="`${marker.frame}-${marker.label}`"
            class="mr-12rpx inline-block rounded-full bg-[#f0f7ff] px-20rpx py-6rpx text-22rpx text-[#1677ff]"
            @click="seek(marker.frame)"
          >
            {{ (marker.frame / 24).toFixed(2) }}s · {{ marker.label }}
          </view>
        </scroll-view>
      </view>

      <!-- 场景 / 属性 -->
      <view class="mt-16rpx bg-white">
        <wd-tabs v-model="tabIndex" shrink>
          <wd-tab :title="`场景（${doc.objects.length}）`" />
          <wd-tab title="属性" />
        </wd-tabs>
      </view>
      <scroll-view scroll-y class="min-h-0 flex-1">
        <!-- 场景：添加对象；列表中选择，就地显示、隐藏、锁定、解锁 -->
        <view v-if="tabIndex === 0" class="pb-24rpx">
          <view class="grid grid-cols-3 gap-12rpx bg-white px-24rpx py-16rpx">
            <wd-button v-for="(label, kind) in directorKinds" :key="kind" size="small" variant="plain" @click="handleAdd(kind)">
              + {{ label }}
            </wd-button>
          </view>
          <view
            class="mx-24rpx mt-16rpx flex items-center gap-16rpx rounded-12rpx bg-white px-24rpx py-20rpx"
            :class="selected === 'camera' ? 'border-2rpx border-[#1677ff] border-solid' : ''"
            @click="handleSelect('camera')"
          >
            <wd-icon name="video-camera" size="32rpx" color="#fa8c16" />
            <text class="min-w-0 flex-1 text-28rpx text-[#333]">摄影机</text>
            <text class="text-24rpx text-[#999]">{{ doc.camera.keys.length }} 帧{{ doc.camera.follow ? ' · 跟随中' : '' }}</text>
          </view>
          <view
            v-for="item in doc.objects"
            :key="item.id"
            class="mx-24rpx mt-16rpx flex items-center gap-16rpx rounded-12rpx bg-white px-24rpx py-20rpx"
            :class="[selected === item.id ? 'border-2rpx border-[#1677ff] border-solid' : '', item.visible ? '' : 'opacity-50']"
            @click="handleSelect(item.id)"
          >
            <view class="h-24rpx w-24rpx shrink-0 rounded-4rpx" :style="{ background: item.color }" />
            <text class="min-w-0 flex-1 truncate text-28rpx text-[#333]">{{ item.name }}</text>
            <text class="text-24rpx text-[#999]">{{ item.keys.length }} 帧</text>
            <wd-icon :name="item.visible ? 'eye' : 'eye-invisible'" size="36rpx" color="#666" @click.stop="patchObject(item.id, { visible: !item.visible })" />
            <wd-icon :name="item.locked ? 'lock' : 'unlock'" size="36rpx" :color="item.locked ? '#fa8c16' : '#666'" @click.stop="patchObject(item.id, { locked: !item.locked })" />
          </view>
          <view v-if="!doc.objects.length" class="px-48rpx py-48rpx text-center text-26rpx text-[#999]">
            添加人物白模、道具后，沿时间轴设置动作与机位；也可在左上角「更多」中载入示例
          </view>
          <view v-if="sceneSummary" class="px-24rpx pt-16rpx text-24rpx text-[#999]">
            {{ sceneSummary }}
          </view>
        </view>

        <!-- 属性 -->
        <DirectorInspector
          v-else
          :document="doc"
          :selected="selected"
          :frame="frame"
          :joint="joint"
          :selected-clip="selectedClip"
          :can-paste="!!poseClipboard"
          @patch-object="patch => patchObject(selected, patch)"
          @patch-key="patchKey"
          @patch-camera="patchCamera"
          @delete-key="handleDeleteKey"
          @move-key="handleMoveKey"
          @remove="handleRemove"
          @duplicate="handleDuplicate"
          @joint="value => joint = value"
          @joint-rotation="handleJointRotation"
          @copy-pose="handleCopyPose"
          @paste-pose="patchKey({ pose: cloneDirector(poseClipboard!) })"
          @mirror-pose="handleMirrorPose"
          @add-clip="handleAddClip"
          @patch-clip="handlePatchClip"
          @remove-clip="handleRemoveClip"
          @select-clip="handleSelectClip"
          @follow="handleFollow"
          @patch-follow="handlePatchFollow"
          @seek="seek"
        />
      </scroll-view>
    </template>

    <!-- 更多：时长、画幅、辅助线、示例、工程文件 -->
    <wd-action-sheet v-model="moreVisible" :actions="moreActions" cancel-text="取消" @select="handleMore" />
  </view>
</template>

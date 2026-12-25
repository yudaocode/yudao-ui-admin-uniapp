<!-- AI 会话工作空间：会话在沙箱里的工作目录，按目录逐级浏览，支持上传、打开、打包下载、删除、清空 -->
<script lang="ts" setup>
import type { AiSessionWorkspaceFileRespVO, AiSessionWorkspaceRespVO } from '@/api/ai/session/workspace'

import { computed, reactive, ref, watch } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  clearSessionWorkspaceMy,
  deleteSessionWorkspaceFileListMy,
  downloadSessionWorkspaceFileMy,
  downloadSessionWorkspaceZipMy,
  getSessionWorkspaceMy,
  uploadSessionWorkspaceFileMy,
} from '@/api/ai/session/workspace'
import { formatDateTime } from '@/utils/date'
import { buildApiDownloadUrl, buildDownloadHeader, formatFileSize } from '@/utils/download'

/** 待上传的文件 */
interface UploadItem {
  path: string // 本地文件路径
  unzip: boolean // 是否解压
}

/** 微信小程序：已打包、写入本地的 ZIP */
interface ZipFile {
  filePath: string // 本地路径
  fileName: string // 文件名
  size: number // 字节数
}

const props = defineProps<{
  sessionId?: number // 会话编号；新会话还没有创建时为空
}>()

const visible = defineModel<boolean>({ required: true }) // 是否显示

const UPLOAD_MAX_COUNT = 9 // 一次选择的文件数量上限

const toast = useToast()
const dialog = useDialog()
const loading = ref(false) // 加载中
const workspace = ref<AiSessionWorkspaceRespVO>() // 工作空间
const refreshTime = ref<Date>() // 最近一次刷新的时间
const currentDirectory = ref('') // 当前浏览的目录，也是上传的目标目录；空为根目录
const selecting = ref(false) // 是否在多选
const checkedPaths = ref<string[]>([]) // 勾选的路径
const uploading = ref(false) // 上传中
const uploadProgress = reactive({ done: 0, total: 0 }) // 上传进度
const downloading = ref(false) // 打包下载中
const zipFile = ref<ZipFile>() // 微信小程序：已打包待转发的 ZIP
const actionVisible = ref(false) // 单项操作菜单
const actionFile = ref<AiSessionWorkspaceFileRespVO>() // 单项操作的文件、目录

const files = computed(() => workspace.value?.files || []) // 文件与目录
const fileCount = computed(() => files.value.filter(item => !item.directory).length) // 文件数，不含目录
const uploadable = computed(() => !!props.sessionId && !!workspace.value?.writable && !uploading.value) // 是否可以上传：会话还没有工作目录时上传会创建
const readable = computed(() => !!props.sessionId && !!workspace.value?.available) // 是否可以浏览、下载：工作目录已存在
const modifiable = computed(() => readable.value && !!workspace.value?.writable) // 是否可以删除、清空：工作目录已存在，且不是子 Agent 的只读会话
const unavailableText = computed(() => {
  if (!props.sessionId) {
    return '发送第一条消息后可以使用工作空间'
  }
  if (!workspace.value) {
    return '正在加载'
  }
  return workspace.value.reason || (workspace.value.writable ? '还没有文件，可以上传' : '工作空间不可用')
}) // 不可用、为空时的说明
const breadcrumbs = computed(() => {
  const items = [{ name: '根目录', path: '' }]
  let path = ''
  for (const name of currentDirectory.value ? currentDirectory.value.split('/') : []) {
    path = path ? `${path}/${name}` : name
    items.push({ name, path })
  }
  return items
}) // 当前目录的路径导航
const entries = computed(() => {
  const paths = new Set(files.value.map(item => item.path))
  return files.value
    .filter((item) => {
      const parent = getParentPath(item.path)
      if (parent === currentDirectory.value) {
        return true
      }
      // 上级目录被截断而缺失时，挂到根目录下展示
      return !currentDirectory.value && !!parent && !paths.has(parent)
    })
    .sort((a, b) => Number(b.directory) - Number(a.directory) || a.path.localeCompare(b.path, 'zh-CN'))
}) // 当前目录下的文件与目录：目录在前，再按名称排序
const actionSheetActions = computed(() => {
  const actions: { name: string, value: string, color?: string }[] = []
  if (actionFile.value && !actionFile.value.directory) {
    actions.push({ name: '打开', value: 'open' })
  }
  if (modifiable.value) {
    actions.push({ name: '删除', value: 'delete', color: '#f5222d' })
  }
  return actions
}) // 单项操作

/** 上级目录的路径 */
function getParentPath(path: string) {
  const index = path.lastIndexOf('/')
  return index > 0 ? path.slice(0, index) : ''
}

/** 展示名称：根目录下挂的截断项展示完整路径 */
function getEntryName(file: AiSessionWorkspaceFileRespVO) {
  const parent = getParentPath(file.path)
  return parent === currentDirectory.value ? file.path.slice(parent ? parent.length + 1 : 0) : file.path
}

/** 刷新：已不存在的路径不再保留勾选、当前目录 */
async function refresh() {
  const sessionId = props.sessionId
  if (!sessionId) {
    workspace.value = undefined
    return
  }
  loading.value = true
  try {
    const data = await getSessionWorkspaceMy(sessionId)
    // 加载期间切换了会话：丢弃
    if (sessionId !== props.sessionId) {
      return
    }
    workspace.value = data
    refreshTime.value = new Date()
    const paths = new Set(data.files.map(item => item.path))
    checkedPaths.value = checkedPaths.value.filter(path => paths.has(path))
    if (currentDirectory.value && !paths.has(currentDirectory.value)) {
      currentDirectory.value = ''
    }
  } finally {
    loading.value = false
  }
}

watch(() => props.sessionId, () => {
  workspace.value = undefined
  refreshTime.value = undefined
  checkedPaths.value = []
  selecting.value = false
  currentDirectory.value = ''
  zipFile.value = undefined
  if (visible.value) {
    refresh()
  }
})

watch(visible, (value) => {
  if (value) {
    refresh()
  }
})

/** 点击条目：多选时切换勾选；目录进入，文件打开 */
function handleEntryClick(file: AiSessionWorkspaceFileRespVO) {
  if (selecting.value) {
    toggleChecked(file.path)
    return
  }
  if (file.directory) {
    currentDirectory.value = file.path
    return
  }
  handleOpen(file)
}

/** 切换勾选 */
function toggleChecked(path: string) {
  checkedPaths.value = checkedPaths.value.includes(path)
    ? checkedPaths.value.filter(item => item !== path)
    : [...checkedPaths.value, path]
}

/** 进入、退出多选 */
function toggleSelecting() {
  selecting.value = !selecting.value
  checkedPaths.value = []
}

/** 打开单项操作菜单 */
function openAction(file: AiSessionWorkspaceFileRespVO) {
  actionFile.value = file
  actionVisible.value = true
}

/** 单项操作 */
function handleActionSelect({ item }: { item: { value: string } }) {
  const file = actionFile.value
  if (!file) {
    return
  }
  if (item.value === 'open') {
    handleOpen(file)
  } else if (item.value === 'delete') {
    return handleDelete([file.path])
  }
}

// ==================== 上传 ====================

/** 选择文件：「上传文件」原样保存，「上传 ZIP」解压到当前目录；H5 使用 chooseFile，微信小程序使用 chooseMessageFile */
function handleChoose(unzip: boolean) {
  if (!uploadable.value) {
    return
  }
  const count = unzip ? 1 : UPLOAD_MAX_COUNT
  // #ifdef MP-WEIXIN
  uni.chooseMessageFile({
    count,
    type: 'file',
    extension: unzip ? ['zip'] : undefined,
    success: res => upload(res.tempFiles.map(file => ({ path: file.path, unzip }))),
  })
  // #endif
  // #ifdef H5
  uni.chooseFile({
    count,
    extension: unzip ? ['.zip'] : undefined,
    success: res => upload((res.tempFiles as any[]).map(file => ({ path: file.path, unzip }))),
  })
  // #endif
}

/** 逐个上传：失败的计数提示，不影响其余文件 */
async function upload(items: UploadItem[]) {
  const sessionId = props.sessionId
  if (!sessionId || items.length === 0 || uploading.value) {
    return
  }
  const directory = currentDirectory.value
  uploading.value = true
  uploadProgress.done = 0
  uploadProgress.total = items.length
  let failed = 0
  try {
    for (const item of items) {
      try {
        await uploadSessionWorkspaceFileMy({ sessionId, directory, unzip: item.unzip, filePath: item.path })
      } catch {
        failed++
      }
      uploadProgress.done++
    }
  } finally {
    uploading.value = false
  }
  if (failed === 0) {
    toast.success(`已上传 ${items.length} 个文件`)
  } else if (failed < items.length) {
    toast.warning(`已上传 ${items.length - failed} 个文件，${failed} 个失败`)
  } else {
    toast.error('上传失败')
  }
  await refresh()
}

// ==================== 打开、下载、删除 ====================

/** 打开文件：H5 下载到本地，小程序下载后用系统能力预览 */
async function handleOpen(file: AiSessionWorkspaceFileRespVO) {
  if (!props.sessionId) {
    return
  }
  try {
    await downloadSessionWorkspaceFileMy(props.sessionId, file.path)
  } catch (error: any) {
    toast.error(error?.message || '文件打开失败，可能不支持预览该格式')
  }
}

/** 打包下载：不传路径时下载全部；H5 直接保存，微信小程序写入本地后由用户点击转发到聊天 */
async function handleDownloadZip(paths?: string[]) {
  const sessionId = props.sessionId
  if (!sessionId || downloading.value) {
    return
  }
  downloading.value = true
  try {
    // #ifdef MP-WEIXIN
    const file = await downloadZipMp(sessionId, paths)
    // 下载期间切换了会话：丢弃
    if (sessionId === props.sessionId) {
      zipFile.value = file
      toast.success('已打包，点击「转发到聊天」保存')
    }
    // #endif
    // #ifndef MP-WEIXIN
    await downloadSessionWorkspaceZipMy({ sessionId, paths }, `workspace-${sessionId}.zip`)
    // #endif
  } catch (error: any) {
    toast.error(error?.message || '下载失败')
  } finally {
    downloading.value = false
  }
}

// #ifdef MP-WEIXIN
/** 读取响应头：小程序响应头的大小写不固定 */
function getResponseHeader(header: Record<string, any> | undefined, name: string) {
  const key = Object.keys(header || {}).find(item => item.toLowerCase() === name)
  return key ? String(header![key]) : ''
}

/** 解析打包失败时返回的 CommonResult 错误提示：按 UTF-8 解码 JSON */
function parseZipErrorMsg(data: ArrayBuffer): string | undefined {
  try {
    const bytes = new Uint8Array(data)
    if (bytes.length === 0 || bytes.length > 4096) {
      return undefined
    }
    let encoded = ''
    bytes.forEach((byte) => {
      encoded += `%${byte.toString(16).padStart(2, '0')}`
    })
    const result = JSON.parse(decodeURIComponent(encoded))
    return typeof result?.msg === 'string' ? result.msg : undefined
  } catch {
    return undefined
  }
}

/** 微信小程序：POST 拿到 ZIP 二进制，写入用户目录；同一会话复用同一文件名，覆盖上一次的打包 */
async function downloadZipMp(sessionId: number, paths?: string[]): Promise<ZipFile> {
  const header = { ...await buildDownloadHeader(), 'Content-Type': 'application/json' }
  const res = await new Promise<UniApp.RequestSuccessCallbackResult>((resolve, reject) => {
    uni.request({
      url: buildApiDownloadUrl('/ai/session/workspace/download-zip-my'),
      method: 'POST',
      header,
      data: { sessionId, paths },
      responseType: 'arraybuffer',
      success: resolve,
      fail: () => reject(new Error('下载失败，请检查网络')),
    })
  })
  const data = res.data as ArrayBuffer
  // 业务错误以 JSON 返回（会话、路径不正确时后端会去掉附件响应头）
  const attachment = /^\s*attachment/i.test(getResponseHeader(res.header, 'content-disposition'))
  if (res.statusCode !== 200 || (!attachment && getResponseHeader(res.header, 'content-type').toLowerCase().includes('application/json'))) {
    throw new Error(parseZipErrorMsg(data) || '下载失败')
  }
  const fileName = `workspace-${sessionId}.zip`
  const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
  await new Promise<void>((resolve, reject) => {
    uni.getFileSystemManager().writeFile({
      filePath,
      data,
      success: () => resolve(),
      fail: () => reject(new Error('ZIP 保存失败，小程序本地空间可能不足')),
    })
  })
  return {
    filePath,
    fileName,
    size: data.byteLength,
  }
}

/** 微信小程序：转发 ZIP 到聊天，须在点击回调里直接调用 */
function handleShareZip() {
  const file = zipFile.value
  if (!file) {
    return
  }
  if (!wx.canIUse('shareFileMessage')) {
    toast.warning('当前微信版本不支持转发文件，请升级微信或在浏览器中下载')
    return
  }
  wx.shareFileMessage({
    filePath: file.filePath,
    fileName: file.fileName,
    fail: (error) => {
      if (!error.errMsg?.includes('cancel')) {
        toast.error(`转发失败：${error.errMsg}`)
      }
    },
  })
}
// #endif

/** 删除文件、目录 */
async function handleDelete(paths: string[]) {
  if (!props.sessionId || !modifiable.value || paths.length === 0) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: paths.length === 1
        ? `确认删除「${paths[0]}」吗？目录会连同其下的文件一起删除`
        : `确认删除选中的 ${paths.length} 项吗？目录会连同其下的文件一起删除`,
    })
  } catch {
    return
  }
  await deleteSessionWorkspaceFileListMy({ sessionId: props.sessionId, paths })
  toast.success('删除成功')
  selecting.value = false
  checkedPaths.value = []
  await refresh()
}

/** 清空 */
async function handleClear() {
  if (!props.sessionId || !modifiable.value) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确认清空工作空间吗？其中的全部文件都会删除，不能恢复' })
  } catch {
    return
  }
  await clearSessionWorkspaceMy(props.sessionId)
  toast.success('已清空')
  await refresh()
}

/** 供会话页在智能体写文件后刷新 */
defineExpose({ refresh })
</script>

<template>
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    :close-on-click-modal="!uploading"
    custom-style="border-radius: 24rpx 24rpx 0 0;"
  >
    <view class="h-[80vh] flex flex-col overflow-hidden bg-white pb-[env(safe-area-inset-bottom)]">
      <!-- 标题 -->
      <view class="shrink-0 px-28rpx pt-24rpx">
        <view class="flex items-center justify-between">
          <view class="flex items-center gap-12rpx">
            <text class="text-31rpx text-[#333] font-semibold">工作空间</text>
            <text v-if="workspace?.available" class="text-22rpx text-[#999]">{{ fileCount }} 个文件</text>
          </view>
          <view class="flex items-center gap-28rpx">
            <wd-icon name="refresh" size="34rpx" :color="loading ? '#ccc' : '#666'" @click="refresh" />
            <wd-icon name="close" size="36rpx" color="#666" @click="visible = false" />
          </view>
        </view>
        <view v-if="workspace?.workingDirectory" class="mt-8rpx break-all text-22rpx text-[#999]">
          {{ workspace.workingDirectory }}
        </view>
        <view v-if="refreshTime" class="mt-4rpx text-22rpx text-[#bbb]">
          刷新于 {{ formatDateTime(refreshTime) }}
        </view>
      </view>

      <!-- 操作栏 -->
      <view v-if="sessionId && (workspace?.available || workspace?.writable)" class="shrink-0 px-28rpx pt-20rpx">
        <view v-if="!selecting" class="flex flex-wrap gap-16rpx">
          <wd-button size="small" icon="upload" :disabled="!uploadable" @click="handleChoose(false)">
            上传文件
          </wd-button>
          <wd-button size="small" variant="plain" :disabled="!uploadable" @click="handleChoose(true)">
            上传 ZIP
          </wd-button>
          <wd-button v-if="readable" size="small" variant="plain" :disabled="entries.length === 0" @click="toggleSelecting">
            多选
          </wd-button>
          <!-- #ifdef H5 || MP-WEIXIN -->
          <wd-button v-if="readable" size="small" variant="plain" :loading="downloading" :disabled="fileCount === 0" @click="handleDownloadZip()">
            下载全部
          </wd-button>
          <!-- #endif -->
          <wd-button v-if="modifiable" size="small" variant="plain" type="danger" :disabled="files.length === 0" @click="handleClear">
            清空
          </wd-button>
        </view>
        <view v-else class="flex flex-wrap items-center gap-16rpx">
          <text class="mr-auto text-24rpx text-[#666]">已选 {{ checkedPaths.length }} 项</text>
          <!-- #ifdef H5 || MP-WEIXIN -->
          <wd-button size="small" variant="plain" :loading="downloading" :disabled="checkedPaths.length === 0" @click="handleDownloadZip(checkedPaths)">
            打包下载
          </wd-button>
          <!-- #endif -->
          <wd-button v-if="modifiable" size="small" type="danger" :disabled="checkedPaths.length === 0" @click="handleDelete(checkedPaths)">
            删除
          </wd-button>
          <wd-button size="small" variant="plain" @click="toggleSelecting">
            取消
          </wd-button>
        </view>
        <!-- #ifdef MP-WEIXIN -->
        <view v-if="zipFile" class="mt-12rpx flex items-center gap-12rpx rounded-12rpx bg-[#f0f7ff] px-20rpx py-16rpx">
          <wd-icon name="file" size="36rpx" color="#1677ff" />
          <view class="min-w-0 flex-1">
            <view class="truncate text-24rpx text-[#333]">
              {{ zipFile.fileName }}
            </view>
            <view class="mt-4rpx text-22rpx text-[#999]">
              {{ formatFileSize(zipFile.size) }} · 转发到聊天后可保存
            </view>
          </view>
          <wd-button size="small" @click="handleShareZip">
            转发到聊天
          </wd-button>
          <wd-icon name="close" size="30rpx" color="#999" @click="zipFile = undefined" />
        </view>
        <!-- #endif -->
        <view v-if="uploading" class="mt-12rpx text-22rpx text-[#1677ff]">
          正在上传 {{ uploadProgress.done }}/{{ uploadProgress.total }}，上传到：{{ currentDirectory || '根目录' }}
        </view>
      </view>

      <!-- 路径导航 -->
      <view v-if="currentDirectory" class="shrink-0 px-28rpx pt-16rpx">
        <scroll-view scroll-x class="whitespace-nowrap">
          <view class="inline-flex items-center gap-8rpx text-24rpx">
            <template v-for="(crumb, index) in breadcrumbs" :key="crumb.path">
              <text v-if="index > 0" class="text-[#ccc]">/</text>
              <text
                :class="index === breadcrumbs.length - 1 ? 'text-[#333]' : 'text-[#1677ff]'"
                @click="currentDirectory = crumb.path"
              >
                {{ crumb.name }}
              </text>
            </template>
          </view>
        </scroll-view>
      </view>

      <!-- 文件列表 -->
      <scroll-view scroll-y class="min-h-0 flex-1">
        <view v-if="loading && !workspace" class="py-80rpx text-center">
          <wd-loading />
        </view>
        <view v-else-if="entries.length === 0" class="px-48rpx py-80rpx text-center text-26rpx text-[#999] leading-42rpx">
          {{ files.length > 0 ? '目录为空' : unavailableText }}
        </view>
        <view v-else class="px-28rpx py-12rpx">
          <view
            v-for="file in entries"
            :key="file.path"
            class="flex items-center gap-16rpx border-b border-b-[#f5f5f5] border-b-solid py-20rpx"
            @click="handleEntryClick(file)"
          >
            <wd-icon
              v-if="selecting"
              :name="checkedPaths.includes(file.path) ? 'check-circle-fill' : 'check-circle'"
              size="36rpx"
              :color="checkedPaths.includes(file.path) ? '#1677ff' : '#ccc'"
            />
            <wd-icon :name="file.directory ? 'folder' : 'file'" size="40rpx" :color="file.directory ? '#faad14' : '#1677ff'" />
            <view class="min-w-0 flex-1">
              <view class="break-all text-27rpx text-[#333]">
                {{ getEntryName(file) }}
              </view>
              <view v-if="!file.directory" class="mt-4rpx text-22rpx text-[#999]">
                {{ formatFileSize(file.size) }}<text v-if="file.updateTime"> · {{ formatDateTime(file.updateTime) }}</text>
              </view>
            </view>
            <wd-icon v-if="!selecting && (modifiable || !file.directory)" name="more" size="36rpx" color="#999" @click.stop="openAction(file)" />
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 单项操作 -->
    <wd-action-sheet v-model="actionVisible" :actions="actionSheetActions" root-portal @select="handleActionSelect" />
  </wd-popup>
</template>

<!-- yd-upload 的 H5 文件预览：全屏展示 Excel、Word、PDF 等文件；仅在 #ifdef H5 中引入 -->
<script lang="ts" setup>
import type { FileViewerController } from './file-preview'
import { onBeforeUnmount, onMounted, ref } from 'vue'

import { getFileExtFromUrl, openAttachment, staticUrl } from '@/utils/download'
import { loadFileViewerEngine } from './file-preview'

const props = defineProps<{
  url: string // 文件地址
  name: string // 文件名称，用于标题和类型识别
}>()

const emit = defineEmits<{
  close: []
}>()

const viewerRef = ref<HTMLElement>() // viewer 挂载点，内容由 viewer 接管，不能放子节点
const status = ref<'loading' | 'ready' | 'error'>('loading') // 预览状态
let controller: FileViewerController | undefined // viewer 控制器

/** 加载预览 */
async function loadPreview() {
  try {
    const engine = await loadFileViewerEngine()
    // 引擎加载期间可能已关闭预览
    if (!viewerRef.value) {
      return
    }
    const options = { theme: 'light' as const, locale: 'zh-CN', toolbar: { theme: false, search: false, download: false } }
    controller = engine.mountViewer(viewerRef.value, { options })
    // 文件下载和解析进度由 viewer 展示
    status.value = 'ready'
    await controller.load({
      url: staticUrl(props.url),
      filename: props.name,
      type: getFileExtFromUrl(props.name) || getFileExtFromUrl(props.url) || undefined,
      options,
    })
  } catch {
    status.value = 'error'
  }
}

/** 初始化 */
onMounted(loadPreview)

/** 卸载 */
onBeforeUnmount(() => {
  controller?.destroy()
})
</script>

<template>
  <wd-root-portal>
    <view class="fixed inset-0 z-900 flex flex-col bg-white">
      <!-- 导航栏 -->
      <wd-navbar
        :title="name" left-arrow right-text="打开/下载" safe-area-inset-top
        @click-left="emit('close')"
        @click-right="openAttachment(url)"
      />
      <!-- 预览内容 -->
      <view class="relative min-h-0 flex-1">
        <div ref="viewerRef" class="h-full w-full" />
        <view v-if="status !== 'ready'" class="absolute inset-0 flex flex-col items-center justify-center gap-24rpx bg-white">
          <wd-loading v-if="status === 'loading'" />
          <template v-else>
            <text class="text-28rpx text-[#999]">预览失败，请打开或下载后查看</text>
            <wd-button size="small" @click="openAttachment(url)">
              打开/下载
            </wd-button>
          </template>
        </view>
      </view>
    </view>
  </wd-root-portal>
</template>

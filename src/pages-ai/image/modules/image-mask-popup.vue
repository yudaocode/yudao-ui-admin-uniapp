<script lang="ts" setup>
import type { AiImageRespVO } from '@/api/ai/image'

import { getCurrentInstance, nextTick, reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { midjourneyModal } from '@/api/ai/image'
import { uploadFileFromPath } from '@/utils/uploadFile'

interface Stroke {
  tool: 'brush' | 'eraser'
  size: number // 原图像素
  points: { x: number, y: number }[] // 原图坐标
}

const emit = defineEmits<{
  success: []
}>()

const PROMPT_MAX = 1200 // 局部重绘提示词长度上限
const BRUSH_COLOR = '#409eff' // 涂抹层的显示颜色

const toast = useToast()
const instance = getCurrentInstance()
const visible = ref(false)
const image = ref<AiImageRespVO>() // 来源作品
const prompt = ref('') // 重绘提示词
const tool = ref<'brush' | 'eraser'>('brush')
const brushSize = ref(30) // 笔刷大小：屏幕像素
const strokes = ref<Stroke[]>([]) // 已完成的笔画
const loadingImage = ref(false) // 原图尺寸加载中
const submitting = ref(false)
const naturalSize = reactive({ width: 0, height: 0 }) // 原图尺寸
const displaySize = reactive({ width: 0, height: 0 }) // 画布展示尺寸
let overlayCanvas: any // 涂抹层画布节点
let drawing: Stroke | undefined // 正在绘制的笔画

/** 打开弹窗：读取原图尺寸，蒙版与原图一一对应 */
async function open(source: AiImageRespVO) {
  image.value = source
  prompt.value = source.prompt || ''
  strokes.value = []
  tool.value = 'brush'
  displaySize.width = 0
  overlayCanvas = undefined
  visible.value = true
  loadingImage.value = true
  try {
    const info = await uni.getImageInfo({ src: source.picUrl! })
    naturalSize.width = info.width
    naturalSize.height = info.height
    const { windowWidth, windowHeight } = uni.getSystemInfoSync()
    const scale = Math.min((windowWidth - 24) / info.width, (windowHeight * 0.45) / info.height)
    displaySize.width = Math.floor(info.width * scale)
    displaySize.height = Math.floor(info.height * scale)
  } catch {
    toast.error('原图加载失败')
    visible.value = false
    return
  } finally {
    loadingImage.value = false
  }
  await nextTick()
  initOverlay()
}

/** 初始化涂抹层画布 */
function initOverlay() {
  uni.createSelectorQuery()
    .in(instance?.proxy)
    .select('#ai-image-mask-overlay')
    .fields({ node: true, size: true }, () => {})
    .exec((res) => {
      const node = res?.[0]?.node
      if (!node) {
        return
      }
      // #ifndef H5
      const pixelRatio = uni.getSystemInfoSync().pixelRatio || 1
      node.width = displaySize.width * pixelRatio
      node.height = displaySize.height * pixelRatio
      // #endif
      overlayCanvas = node
      redraw()
    })
}

/** 屏幕坐标 → 原图坐标 */
function getPoint(event: any) {
  const touch = event.touches?.[0] || event.changedTouches?.[0] || {}
  const ratio = naturalSize.width / displaySize.width
  return {
    x: (touch.x ?? 0) * ratio,
    y: (touch.y ?? 0) * ratio,
  }
}

/** 绘制笔画；mask 为 true 时画到蒙版（画笔白色、橡皮擦黑色） */
function drawStroke(ctx: any, stroke: Stroke, mask: boolean) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = stroke.size
  if (mask) {
    ctx.globalCompositeOperation = 'source-over'
    ctx.strokeStyle = stroke.tool === 'brush' ? '#ffffff' : '#000000'
  } else {
    ctx.globalCompositeOperation = stroke.tool === 'brush' ? 'source-over' : 'destination-out'
    ctx.strokeStyle = BRUSH_COLOR
  }
  ctx.fillStyle = ctx.strokeStyle
  const [first, ...rest] = stroke.points
  ctx.beginPath()
  if (rest.length === 0) {
    ctx.arc(first.x, first.y, stroke.size / 2, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.moveTo(first.x, first.y)
    rest.forEach(point => ctx.lineTo(point.x, point.y))
    ctx.stroke()
  }
  ctx.restore()
}

/** 重绘涂抹层：按画布实际像素换算到原图坐标 */
function redraw() {
  if (!overlayCanvas || !naturalSize.width) {
    return
  }
  const ctx = overlayCanvas.getContext('2d')
  const ratio = overlayCanvas.width / naturalSize.width
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  strokes.value.forEach(stroke => drawStroke(ctx, stroke, false))
  if (drawing) {
    drawStroke(ctx, drawing, false)
  }
}

/** 开始涂抹 */
function handleTouchStart(event: any) {
  if (!overlayCanvas) {
    return
  }
  const ratio = naturalSize.width / displaySize.width
  drawing = { tool: tool.value, size: brushSize.value * ratio, points: [getPoint(event)] }
  redraw()
}

/** 涂抹中 */
function handleTouchMove(event: any) {
  if (!drawing) {
    return
  }
  drawing.points.push(getPoint(event))
  redraw()
}

/** 结束涂抹 */
function handleTouchEnd() {
  if (!drawing) {
    return
  }
  strokes.value.push(drawing)
  drawing = undefined
  redraw()
}

/** 撤销 */
function handleUndo() {
  strokes.value.pop()
  redraw()
}

/** 清空 */
function handleClear() {
  strokes.value = []
  redraw()
}

/** 在画布上绘制蒙版：黑底，白色为重绘区域 */
function paintMask(canvas: any) {
  canvas.width = naturalSize.width
  canvas.height = naturalSize.height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  strokes.value.forEach(stroke => drawStroke(ctx, stroke, true))
}

/** 生成蒙版图片的临时路径 */
async function buildMaskPath(): Promise<string> {
  // #ifdef H5
  const canvas = document.createElement('canvas')
  paintMask(canvas)
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) {
    throw new Error('蒙版生成失败')
  }
  return URL.createObjectURL(blob)
  // #endif
  // #ifndef H5
  return await new Promise<string>((resolve, reject) => {
    uni.createSelectorQuery()
      .in(instance?.proxy)
      .select('#ai-image-mask-export')
      .fields({ node: true, size: true }, () => {})
      .exec((res) => {
        const node = res?.[0]?.node
        if (!node) {
          reject(new Error('蒙版生成失败'))
          return
        }
        paintMask(node)
        uni.canvasToTempFilePath({
          canvas: node,
          fileType: 'png',
          success: result => resolve(result.tempFilePath),
          fail: () => reject(new Error('蒙版生成失败')),
        } as any, instance?.proxy)
      })
  })
  // #endif
}

/** 提交：蒙版上传到文件服务，再提交局部重绘 */
async function handleSubmit() {
  if (!strokes.value.some(stroke => stroke.tool === 'brush')) {
    toast.warning('请先涂抹需要重绘的区域')
    return
  }
  if (!prompt.value.trim()) {
    toast.warning('请输入重绘提示词')
    return
  }
  const source = image.value!
  submitting.value = true
  try {
    const maskPath = await buildMaskPath()
    const maskName = `mask-${source.id}-${Date.now()}.png`
    const maskUrl = await uploadFileFromPath(maskPath, undefined, 'image/png', maskName)
    await midjourneyModal({ id: source.id, prompt: prompt.value, maskUrl })
    toast.success('已提交局部重绘')
    visible.value = false
    emit('success')
  } catch (error: any) {
    // 蒙版生成失败不经过请求层，这里补充提示
    if (error?.message === '蒙版生成失败') {
      toast.error(error.message)
    }
  } finally {
    submitting.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- Midjourney 局部重绘：涂抹蒙版（黑底，白色为重绘区域） -->
  <wd-popup
    v-model="visible"
    position="bottom"
    safe-area-inset-bottom
    :close-on-click-modal="false"
    custom-style="max-height: 88vh; box-sizing: border-box; border-radius: 32rpx 32rpx 0 0;"
  >
    <view class="p-24rpx">
      <view class="mb-16rpx flex items-center justify-between">
        <text class="text-32rpx text-[#222] font-semibold">局部重绘</text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>

      <!-- 工具栏 -->
      <view class="flex flex-wrap items-center gap-16rpx">
        <wd-radio-group v-model="tool" type="button" inline>
          <wd-radio value="brush">
            画笔
          </wd-radio>
          <wd-radio value="eraser">
            橡皮擦
          </wd-radio>
        </wd-radio-group>
        <wd-button size="small" variant="plain" :disabled="strokes.length === 0" @click="handleUndo">
          撤销
        </wd-button>
        <wd-button size="small" variant="plain" :disabled="strokes.length === 0" @click="handleClear">
          清空
        </wd-button>
      </view>
      <view class="mt-12rpx flex items-center gap-16rpx text-24rpx text-[#666]">
        <text class="shrink-0">笔刷</text>
        <view class="min-w-0 flex-1">
          <wd-slider v-model="brushSize" :min="10" :max="80" popover-visible="never" />
        </view>
        <text class="shrink-0 text-[#999]">涂抹需要重绘的区域</text>
      </view>

      <!-- 画布：图片 + 涂抹层 -->
      <view class="mt-16rpx flex justify-center rounded-12rpx bg-[#f5f5f5]">
        <view v-if="loadingImage" class="h-400rpx flex items-center justify-center">
          <wd-loading />
        </view>
        <view v-else-if="displaySize.width" class="relative" :style="{ width: `${displaySize.width}px`, height: `${displaySize.height}px` }">
          <wd-img :src="image?.picUrl" :width="`${displaySize.width}px`" :height="`${displaySize.height}px`" mode="scaleToFill" />
          <canvas
            id="ai-image-mask-overlay"
            canvas-id="ai-image-mask-overlay"
            type="2d"
            :hidpi="false"
            disable-scroll
            class="absolute left-0 top-0 opacity-50"
            :style="{ width: `${displaySize.width}px`, height: `${displaySize.height}px` }"
            @touchstart="handleTouchStart"
            @touchmove="handleTouchMove"
            @touchend="handleTouchEnd"
            @touchcancel="handleTouchEnd"
          />
        </view>
      </view>

      <!-- 小程序导出蒙版用的隐藏画布：尺寸与原图一致 -->
      <!-- #ifndef H5 -->
      <canvas id="ai-image-mask-export" type="2d" class="fixed left-[-9999px] top-0 h-100px w-100px" />
      <!-- #endif -->

      <view class="mt-16rpx overflow-hidden border border-[#eee] rounded-12rpx border-solid">
        <wd-textarea
          v-model="prompt"
          :maxlength="PROMPT_MAX"
          show-word-limit
          placeholder="描述重绘区域的内容，例如：换成一顶红色的帽子"
        />
      </view>

      <view class="mt-24rpx flex gap-24rpx">
        <wd-button class="flex-1" variant="plain" @click="visible = false">
          取消
        </wd-button>
        <wd-button class="flex-1" type="primary" :loading="submitting" @click="handleSubmit">
          提交重绘
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

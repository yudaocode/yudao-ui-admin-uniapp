<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="AI 思维导图"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink>
        <wd-tab title="生成" />
        <wd-tab title="历史" />
      </wd-tabs>
    </view>

    <!-- 当前生成：切换 Tab 时保留输入和画布 -->
    <scroll-view v-show="tabIndex === 0" scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <MindmapInputPanel
          ref="inputRef"
          :generating="isGenerating"
          @submit="handleSubmit"
          @direct-generate="directGenerate"
        />
        <view class="mt-24rpx">
          <MindmapResult
            :content="canvasContent"
            :stream-content="streamContent"
            :generating="isGenerating"
            :status="status"
            :show-usage="showUsage"
            :usage="usage"
            @stop="stopStream"
          />
        </view>
      </view>
    </scroll-view>

    <!-- 历史列表 -->
    <MindmapHistoryList v-if="tabIndex === 1" />
  </view>
</template>

<script lang="ts" setup>
import type { AiMindMapGenerateReq, AiMindMapGenerateResp } from '@/api/ai1/mindmap'
import type { MindMapStatus } from './constants'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onUnmounted, ref } from 'vue'
import { generateMindMap } from '@/api/ai1/mindmap'
import { createSseController } from '@/http/sse'
import { navigateBackPlus } from '@/utils'
import { MindMapContentExample } from '@/utils/constants'
import MindmapHistoryList from './components/mindmap-history-list.vue'
import MindmapInputPanel from './components/mindmap-input-panel.vue'
import MindmapResult from './components/mindmap-result.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const tabIndex = ref(0) // 当前 Tab：0 生成、1 历史
const inputRef = ref<InstanceType<typeof MindmapInputPanel>>() // 输入组件引用
// 以下状态只在当前页面内存，离开页面后不恢复
const canvasContent = ref(MindMapContentExample) // 画布渲染的 Markdown；首次进入为内置示例
const streamContent = ref('') // 本次生成的流式内容
const isGenerating = ref(false) // 是否正在生成
const status = ref<MindMapStatus>('') // 状态标签
const usage = ref<Pick<AiMindMapGenerateResp, 'inputTokens' | 'outputTokens' | 'totalTokens'>>() // 本次请求的 Token 快照，不归属画布上的旧导图
const showUsage = ref(false) // 只有 AI 生成的请求展示 Token
const streamController = ref<AbortController>() // 流式请求控制器

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 使用已有 Markdown 直接渲染：不调模型、不展示 Token、不落库 */
function directGenerate(content: string) {
  if (!content || !content.trim()) {
    toast.warning('请输入 Markdown 内容')
    return
  }
  canvasContent.value = content
  status.value = ''
  usage.value = undefined
  showUsage.value = false
}

/** 生成失败：画布仍是原来的导图，不回填文本框 */
function finishFail(msg: string) {
  if (!isGenerating.value) {
    return
  }
  isGenerating.value = false
  status.value = 'fail'
  toast.error(msg)
}

/** 正常结束：非空结果交给画布并回填“已有 Markdown”；空结果保留原来的导图 */
function finishClose() {
  if (!isGenerating.value) {
    return
  }
  isGenerating.value = false
  const content = streamContent.value
  if (!content.trim()) {
    status.value = 'empty'
    toast.warning('生成结果为空，请重试或更换模型')
    return
  }
  status.value = 'success'
  canvasContent.value = content
  inputRef.value?.setMarkdown(content)
}

/** 提交 AI 生成：不自动重试 */
function handleSubmit(data: AiMindMapGenerateReq) {
  if (isGenerating.value) {
    return
  }
  isGenerating.value = true
  status.value = 'generating'
  streamContent.value = ''
  usage.value = undefined
  showUsage.value = true
  const ctrl = createSseController()
  streamController.value = ctrl
  void generateMindMap({
    data,
    ctrl,
    onMessage: (res) => {
      const { code, data, msg } = JSON.parse(res.data)
      // 业务错误帧（模型不可用、上游失败等）：提示原因并结束
      if (code !== 0) {
        finishFail(msg || '生成失败')
        ctrl.abort()
        return
      }
      // Token 取最新快照，不累加；仅携带用量的尾帧 content 为空字符串
      usage.value = {
        inputTokens: data?.inputTokens ?? null,
        outputTokens: data?.outputTokens ?? null,
        totalTokens: data?.totalTokens ?? null,
      }
      if (data?.content) {
        streamContent.value += data.content
      }
    },
    onClose: () => {
      if (streamController.value === ctrl) {
        streamController.value = undefined
      }
      finishClose()
    },
    onError: (error) => {
      console.error('生成思维导图失败', error)
      finishFail('生成失败，请稍后重试')
    },
  }).catch(() => undefined)
}

/** 终止生成：保留原来的导图 */
function stopStream() {
  streamController.value?.abort()
  streamController.value = undefined
  if (isGenerating.value) {
    isGenerating.value = false
    status.value = ''
  }
}

/** 卸载：取消生成 */
onUnmounted(stopStream)
</script>

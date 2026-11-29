<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="AI 写作翻译"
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

    <!-- 当前生成：切换 Tab 时保留表单和结果 -->
    <view v-show="tabIndex === 0" class="min-h-0 flex flex-1 flex-col">
      <scroll-view scroll-y class="min-h-0 flex-1" :scroll-top="scrollTop">
        <view class="p-24rpx">
          <WriteInputPanel
            ref="inputRef"
            :writing="isWriting"
            @example="handleExample"
            @reset="handleReset"
          />
          <view class="mt-24rpx">
            <WriteResult v-model:content="writeResult" :writing="isWriting" :usage="writeResp" @stop="stopStream" />
          </view>
        </view>
      </scroll-view>

      <!-- 底部操作按钮 -->
      <view class="yd-detail-footer">
        <view class="yd-detail-footer-actions">
          <wd-button class="flex-1" variant="plain" :disabled="isWriting" @click="inputRef?.reset()">
            重置
          </wd-button>
          <wd-button v-if="isWriting" class="flex-1" type="danger" @click="stopStream">
            终止生成
          </wd-button>
          <wd-button v-else class="flex-1" type="primary" @click="handleSubmit">
            生成
          </wd-button>
        </view>
      </view>
    </view>

    <!-- 历史列表 -->
    <WriteHistoryList v-if="tabIndex === 1" />
  </view>
</template>

<script lang="ts" setup>
import type { AiWriteGenerateResp } from '@/api/ai1/write'
import type { AiWriteTypeEnum } from '@/utils/constants'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { nextTick, onUnmounted, ref } from 'vue'
import { writeStream } from '@/api/ai1/write'
import { createSseController } from '@/http/sse'
import { navigateBackPlus } from '@/utils'
import WriteHistoryList from './components/write-history-list.vue'
import WriteInputPanel from './components/write-input-panel.vue'
import WriteResult from './components/write-result.vue'
import { WRITE_EXAMPLE } from './constants'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const tabIndex = ref(0) // 当前 Tab：0 生成、1 历史
const inputRef = ref<InstanceType<typeof WriteInputPanel>>() // 写作参数组件引用
const writeResult = ref('') // 写作结果
const isWriting = ref(false) // 是否正在写作中
const writeResp = ref<AiWriteGenerateResp>() // 最近一帧的生成结果，用于展示 Token 用量；示例、重置时为空
const streamController = ref<AbortController>() // 流式请求控制器
const scrollTop = ref(0) // 滚动位置：生成过程中滚到底部

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 执行写作：不自动重试 */
function handleSubmit() {
  if (isWriting.value || !inputRef.value) {
    return
  }
  const error = inputRef.value.validate()
  if (error) {
    toast.warning(error)
    return
  }
  writeResult.value = ''
  writeResp.value = undefined
  isWriting.value = true
  const ctrl = createSseController()
  streamController.value = ctrl
  void writeStream({
    data: inputRef.value.getSubmitData(),
    ctrl,
    onMessage: async (res) => {
      const { code, data, msg } = JSON.parse(res.data)
      // 业务错误帧（参数不正确、模型不可用、上游失败等）：提示原因并结束
      if (code !== 0) {
        toast.error(msg || '写作失败')
        stopStream()
        return
      }
      // Token 取最新快照，不累加；仅携带用量的尾帧 content 为空字符串
      writeResp.value = data
      if (!data.content) {
        return
      }
      writeResult.value += data.content
      await nextTick()
      scrollTop.value = scrollTop.value === 999999 ? 999998 : 999999
    },
    onError: (error) => {
      console.error('写作异常', error)
      if (isWriting.value) {
        toast.error('写作失败，请稍后重试')
      }
      stopStream()
    },
    onClose: () => {
      if (streamController.value === ctrl) {
        isWriting.value = false
        streamController.value = undefined
      }
    },
  }).catch(() => undefined)
}

/** 停止流式生成 */
function stopStream() {
  streamController.value?.abort()
  streamController.value = undefined
  isWriting.value = false
}

/** 点击示例：撰写 / 回复在预览显示示例正文；新场景只填表单 */
function handleExample(type: AiWriteTypeEnum) {
  writeResult.value = WRITE_EXAMPLE[type].data || ''
  writeResp.value = undefined // 示例内容不是模型生成，不展示用量
}

/** 重置时清空写作结果 */
function handleReset() {
  writeResult.value = ''
  writeResp.value = undefined
}

/** 卸载：取消生成 */
onUnmounted(stopStream)
</script>

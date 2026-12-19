<script lang="ts" setup>
import type { AiSessionMessageRespVO } from '@/api/ai/session/message'

import { ref, watch } from 'vue'

import { getSessionMessageMyList } from '@/api/ai/session/message'
import { getSessionMessageText, isSessionSummaryMessage } from '@/pages-ai/utils'
import { AiSessionMessageRoleEnum, AiSessionMessageStatusEnum, DICT_TYPE } from '@/utils/constants'

import MessageParts from './message-parts.vue'

const props = defineProps<{
  version: number // 根会话页面收到子 Agent 结束、会话更新的次数，变化时回读
}>()

const visible = ref(false)
const loading = ref(false)
const title = ref('')
const list = ref<AiSessionMessageRespVO[]>([]) // 子会话的消息
let sessionId: number | undefined // 子会话编号
let refreshing = false
let refreshPending = false // 回读中又收到更新：结束后再回读一次

/** 打开：加载子会话的消息；已打开时（下钻下一层子 Agent）替换为新的子会话 */
function open(id: number, popupTitle: string) {
  sessionId = id
  title.value = popupTitle
  list.value = []
  visible.value = true
  getList()
}

/**
 * 加载消息；silent 为回读，不展示加载中。生成中的回复只展示已落库的内容与状态，不接收逐字正文，结束后随会话更新回读完整内容。
 * 合并同一时刻的多次更新：回读中再收到的，结束后再回读一次
 */
async function getList(silent = false) {
  if (refreshing) {
    refreshPending = true
    return
  }
  const id = sessionId!
  refreshing = true
  loading.value = !silent
  let data: AiSessionMessageRespVO[] | undefined
  try {
    // 回读失败：保留已展示的内容，下次更新时重试
    data = await getSessionMessageMyList(id).catch(() => undefined)
  } finally {
    loading.value = false
    refreshing = false
  }
  if (data && id === sessionId && visible.value) {
    list.value = data
  }
  if (refreshPending && sessionId && visible.value) {
    refreshPending = false
    getList(true)
  }
}

/** 根会话页面收到子 Agent 结束、会话更新：回读 */
watch(() => props.version, () => {
  if (visible.value && sessionId) {
    getList(true)
  }
})

/** 关闭：不停止生成 */
watch(visible, (value) => {
  if (!value) {
    refreshPending = false
    sessionId = undefined
    list.value = []
  }
})

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- 子 Agent 会话的只读查看：任务与回复；不建连接，根会话页面收到子 Agent 结束、会话更新时回读 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="height: 80vh; border-radius: 32rpx 32rpx 0 0; overflow: hidden;"
  >
    <view class="h-full flex flex-col overflow-hidden bg-[#f7f8fa]">
      <view class="flex shrink-0 items-center gap-16rpx border-b border-b-[#eee] border-b-solid bg-white px-28rpx py-24rpx">
        <text class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">{{ title }}</text>
        <wd-icon name="close" size="32rpx" color="#999" @click="visible = false" />
      </view>
      <scroll-view scroll-y class="min-h-0 flex-1">
        <view class="flex flex-col gap-28rpx px-28rpx py-24rpx">
          <template v-for="item in list" :key="item.id">
            <!-- 任务：上层 Agent 交给子 Agent 的 prompt -->
            <view v-if="item.role === AiSessionMessageRoleEnum.USER">
              <view class="mb-8rpx text-22rpx text-[#999]">
                任务
              </view>
              <view class="whitespace-pre-wrap break-all rounded-16rpx bg-white px-24rpx py-16rpx text-26rpx text-[#333] leading-42rpx">
                {{ getSessionMessageText(item) }}
              </view>
            </view>
            <!-- 子 Agent 的回复；状态按字典展示，完成时不展示 -->
            <view v-else-if="!isSessionSummaryMessage(item)">
              <view class="mb-8rpx flex items-center gap-12rpx text-22rpx text-[#999]">
                <text>回复</text>
                <dict-tag
                  v-if="item.status !== AiSessionMessageStatusEnum.SUCCESS"
                  :type="DICT_TYPE.AI_SESSION_MESSAGE_STATUS"
                  :value="item.status"
                />
              </view>
              <MessageParts :parts="item.parts" :generating="item.status === AiSessionMessageStatusEnum.GENERATING" />
            </view>
          </template>
          <view v-if="loading" class="py-80rpx text-center">
            <wd-loading />
          </view>
          <view v-else-if="list.length === 0" class="py-80rpx text-center text-26rpx text-[#999]">
            暂无内容
          </view>
        </view>
      </scroll-view>
    </view>
  </wd-popup>
</template>

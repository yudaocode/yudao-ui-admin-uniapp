<!-- Agent 会话明细页 -->
<script lang="ts" setup>
import type { AiSessionMessageRespVO } from '@/api/ai1/session/message'

import { computed, ref } from 'vue'

import { getSessionMessagePage } from '@/api/ai1/session/message'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'
import { formatSessionMessageExtraText, formatSessionMessageTokens } from '@/pages-ai1/utils/format'
import { getCurrentManagerSession, getSessionMessageText } from '@/pages-ai1/utils/session'
import { decodeUrlText, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string // 会话编号
  title?: string // 会话标题兜底（刷新页面时使用）
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const sessionId = computed(() => parseId(props.id)) // 会话编号：复用 parseId 保留大 Long 字符串语义
const session = computed(() => getCurrentManagerSession(sessionId.value)) // 当前会话摘要
const list = ref<AiSessionMessageRespVO[]>([])
const pagingRef = ref<ZPagingRef<AiSessionMessageRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/session/manager/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  if (!sessionId.value || !hasAccessByCodes(['ai1:session:query-message'])) {
    pagingRef.value?.complete([])
    return
  }
  try {
    const data = await getSessionMessagePage({ sessionId: sessionId.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="会话明细"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 会话摘要与消息列表：仅拥有消息查询权限时才请求消息分页 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      :auto="hasAccessByCodes(['ai1:session:query-message'])"
      :refresher-enabled="hasAccessByCodes(['ai1:session:query-message'])"
      :hide-empty-view="!hasAccessByCodes(['ai1:session:query-message'])"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无消息"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <!-- 会话基本信息 -->
        <view class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="编号" :value="session?.id ?? sessionId ?? '-'" />
            <wd-cell title="标题" :value="session?.title || decodeUrlText(props.title) || '-'" />
            <template v-if="session">
              <wd-cell title="Agent" :value="session.agentName || session.agentId" />
              <wd-cell title="用户" :value="session.userNickname || session.userId" />
              <wd-cell title="会话模型" :value="session.modelName || 'Agent 默认模型'" />
              <wd-cell title="消息数" :value="session.messageCount ?? '-'" />
              <wd-cell title="创建时间" :value="formatDateTime(session.createTime) || '-'" />
              <wd-cell title="最近活跃" :value="formatDateTime(session.updateTime) || '-'" />
            </template>
          </wd-cell-group>
        </view>

        <!-- 消息正文标题 -->
        <view class="mb-16rpx px-4rpx text-28rpx text-[#333] font-semibold">
          消息正文
        </view>

        <!-- 无查看会话消息权限：保留上方会话摘要，不主动请求消息列表 -->
        <view
          v-if="!hasAccessByCodes(['ai1:session:query-message'])"
          class="rounded-12rpx bg-white px-48rpx py-120rpx text-center text-26rpx text-[#999] shadow-sm"
        >
          暂无查看会话消息的权限
        </view>

        <!-- 消息卡片 -->
        <template v-else>
          <view
            v-for="item in list"
            :key="item.id"
            class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          >
            <view class="flex items-center gap-12rpx">
              <dict-tag :type="DICT_TYPE.AI_SESSION_MESSAGE_ROLE" :value="item.role" />
              <dict-tag :type="DICT_TYPE.AI_SESSION_MESSAGE_STATUS" :value="item.status" />
              <text class="ml-auto text-24rpx text-[#999]">#{{ item.id }}</text>
            </view>

            <!-- 只读查看：正文按纯文本展示，不渲染 Markdown，不触发图片等外部请求 -->
            <view
              v-if="getSessionMessageText(item)"
              class="mt-16rpx whitespace-pre-wrap break-all text-26rpx text-[#333] leading-42rpx"
            >
              {{ getSessionMessageText(item) }}
            </view>
            <view v-else class="mt-16rpx text-26rpx text-[#bbb]">
              （无正文）
            </view>

            <!-- 思考、工具、引用只给数量；附件只给文件名 -->
            <view
              v-if="formatSessionMessageExtraText(item)"
              class="mt-12rpx break-all text-22rpx text-[#666] leading-34rpx"
            >
              {{ formatSessionMessageExtraText(item) }}
            </view>

            <view class="mt-12rpx flex flex-wrap items-center gap-x-20rpx gap-y-4rpx text-22rpx text-[#999]">
              <text v-if="item.model">模型：{{ item.model }}</text>
              <text>Token：{{ formatSessionMessageTokens(item.totalTokens) }}</text>
              <text>{{ formatDateTime(item.createTime) }}</text>
            </view>
          </view>
        </template>
      </view>
    </z-paging>
  </view>
</template>

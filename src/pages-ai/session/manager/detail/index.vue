<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      :title="decodeUrlText(props.title) || '会话明细'"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 无查看消息权限 -->
    <view v-if="!hasAccessByCodes(['ai:session:query-message'])" class="px-48rpx py-120rpx text-center text-26rpx text-[#999]">
      暂无查看会话消息的权限
    </view>

    <!-- 消息列表：按编号倒序 -->
    <z-paging
      v-else
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无消息"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="flex items-center gap-12rpx">
            <wd-tag :type="item.role === AiSessionMessageRoleEnum.USER ? 'primary' : 'success'" variant="light">
              {{ item.role === AiSessionMessageRoleEnum.USER ? '用户' : '助手' }}
            </wd-tag>
            <wd-tag :type="STATUS_TAG_TYPES[item.status] || 'default'" variant="light">
              {{ STATUS_LABELS[item.status] ?? item.status }}
            </wd-tag>
            <text class="ml-auto text-24rpx text-[#999]">#{{ item.id }}</text>
          </view>
          <!-- 正文：只取正文片段；思考、工具、引用、附件显示为计数标签 -->
          <view
            class="mt-16rpx whitespace-pre-wrap break-all text-26rpx text-[#333] leading-42rpx"
            :class="expandedIds.has(item.id) ? '' : 'line-clamp-3'"
            @click="toggleRow(item.id)"
          >
            {{ getSessionMessageText(item) || '（无正文）' }}
          </view>
          <view class="mt-12rpx flex flex-wrap gap-12rpx">
            <wd-tag v-if="countPart(item, AiSessionMessagePartTypeEnum.REASONING)" variant="light">
              思考 {{ countPart(item, AiSessionMessagePartTypeEnum.REASONING) }}
            </wd-tag>
            <wd-tag v-if="countPart(item, AiSessionMessagePartTypeEnum.TOOL)" variant="light">
              工具 {{ countPart(item, AiSessionMessagePartTypeEnum.TOOL) }}
            </wd-tag>
            <wd-tag v-if="item.chunks?.length" variant="light">
              引用 {{ item.chunks.length }}
            </wd-tag>
            <wd-tag v-if="item.webSearchPages?.length" variant="light">
              联网 {{ item.webSearchPages.length }}
            </wd-tag>
            <wd-tag v-for="(attachment, index) in item.attachments || []" :key="index" type="warning" variant="light">
              {{ attachment.name }}
            </wd-tag>
          </view>
          <view v-if="item.role === AiSessionMessageRoleEnum.ASSISTANT" class="mt-12rpx text-24rpx text-[#999]">
            模型：{{ item.model || '-' }} / Token：{{ formatAiTokens(item.inputTokens) }} · {{ formatAiTokens(item.outputTokens) }} · {{ formatAiTokens(item.totalTokens) }}
          </view>
          <view v-if="item.requestId" class="mt-8rpx break-all text-22rpx text-[#999]">
            请求编号：{{ item.requestId }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            {{ formatDateTime(item.createTime) }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

<script lang="ts" setup>
import type { SessionMessage } from '@/api/ai/session/message'
import { ref } from 'vue'
import { getSessionMessagePage } from '@/api/ai/session/message'
import { useAccess } from '@/hooks/useAccess'
import { decodeUrlText, navigateBackPlus } from '@/utils'
import {
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum,
  formatAiTokens,
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getSessionMessageText } from '../../utils'
import { AI_LIST_LOADING_MORE } from '@/pages-ai/components/constants'

const props = defineProps<{
  id?: string // 会话编号
  title?: string // 会话标题，仅用于导航栏展示
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const STATUS_LABELS: Record<number, string> = { // 消息状态文案
  [AiSessionMessageStatusEnum.GENERATING]: '生成中',
  [AiSessionMessageStatusEnum.SUCCESS]: '完成',
  [AiSessionMessageStatusEnum.FAILED]: '失败',
  [AiSessionMessageStatusEnum.STOPPED]: '已停止',
}
const STATUS_TAG_TYPES: Record<number, 'primary' | 'success' | 'danger' | 'default'> = { // 消息状态标签类型
  [AiSessionMessageStatusEnum.GENERATING]: 'primary',
  [AiSessionMessageStatusEnum.SUCCESS]: 'success',
  [AiSessionMessageStatusEnum.FAILED]: 'danger',
  [AiSessionMessageStatusEnum.STOPPED]: 'default',
}

const { hasAccessByCodes } = useAccess()
const list = ref<SessionMessage[]>([]) // 消息列表
const pagingRef = ref<any>() // 分页组件引用
const expandedIds = ref(new Set<number>()) // 已展开全文的消息

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询消息分页 */
async function queryList(pageNo: number, pageSize: number) {
  if (!props.id) {
    pagingRef.value?.complete([])
    return
  }
  try {
    const data = await getSessionMessagePage({ sessionId: Number(props.id), pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 某类片段的数量 */
function countPart(item: SessionMessage, type: string) {
  return (item.parts || []).filter(part => part.type === type).length
}

/** 展开、收起单条消息的全文 */
function toggleRow(id: number) {
  const ids = new Set(expandedIds.value)
  if (ids.has(id)) {
    ids.delete(id)
  } else {
    ids.add(id)
  }
  expandedIds.value = ids
}
</script>

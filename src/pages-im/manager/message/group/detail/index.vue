<!-- 群聊消息详情页 -->
<script lang="ts" setup>
import type { ImGroupMessageManagerRespVO } from '@/api/im/manager/message/group'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { getManagerGroupMessage } from '@/api/im/manager/message/group'
import MessageContent from '@/pages-im/components/message-content.vue'
import { ImConversationType } from '@/pages-im/utils/constants'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatJson } from '@/utils/format'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<ImGroupMessageManagerRespVO>()

const atUserText = computed(() => {
  const ids = detailData.value?.atUserIds
  if (!ids?.length) {
    return '-'
  }
  const names = (detailData.value?.atUserNicknames || []).map((name, index) => name || `用户 ${ids[index]}`)
  return names.length ? names.join('、') : '-'
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-im/manager/message/group/index')
}

/** 加载群聊消息详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getManagerGroupMessage(parseId(props.id) as number)
  } finally {
    toast.close()
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="群聊消息详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="消息编号" :value="detailData?.id || '-'" />
        <wd-cell title="客户端消息号" :value="detailData?.clientMessageId || '-'" />
        <wd-cell title="所属群" :value="detailData?.groupName || (detailData ? `群 ${detailData.groupId}` : '-')" />
        <wd-cell title="发送人" :value="detailData?.senderNickname || (detailData ? `用户 ${detailData.senderId}` : '-')" />
        <wd-cell title="消息类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.IM_CONTENT_TYPE" :value="detailData.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="@用户" :value="atUserText" />
        <wd-cell title="回执状态">
          <dict-tag v-if="detailData?.receiptStatus != null" :type="DICT_TYPE.IM_MESSAGE_RECEIPT_STATUS" :value="detailData.receiptStatus" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.IM_MESSAGE_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="发送时间" :value="formatDateTime(detailData?.sendTime) || '-'" />
      </wd-cell-group>

      <!-- 消息内容 -->
      <view class="mt-20rpx bg-white p-24rpx">
        <view class="mb-16rpx text-28rpx text-[#999]">
          消息内容
        </view>
        <view v-if="detailData" class="inline-block max-w-full rounded-12rpx bg-[#f7f8fa] p-20rpx text-28rpx text-[#333]">
          <MessageContent
            :type="detailData.type"
            :content="detailData.content"
            :conversation-type="ImConversationType.GROUP"
          />
        </view>
      </view>

      <!-- 原始内容，便于排查暂未识别的扩展消息 -->
      <view class="mt-20rpx bg-white p-24rpx">
        <view class="mb-16rpx text-28rpx text-[#999]">
          原始内容
        </view>
        <text selectable class="whitespace-pre-wrap break-all text-24rpx text-[#666] leading-36rpx">{{ formatJson(detailData?.content, '-') }}</text>
      </view>
    </view>
  </view>
</template>

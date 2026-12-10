<!-- IM 查找聊天内容页 -->
<script lang="ts" setup>
import { onHide, onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { ImConversationType } from '@/pages-im/utils/constants'
import { buildConversationMessageUrl } from '@/pages-im/utils/conversation'
import { navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import MessageHistory from './modules/message-history.vue'

const props = defineProps<{
  targetId?: number | string
  title?: string
  type?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const active = ref(true) // 页面是否显示
const conversationType = computed(() => Number(props.type || ImConversationType.PRIVATE))
const targetId = computed(() => parseId(props.targetId) as number) // 会话目标编号

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-im/home/conversation/index')
}

/** 定位聊天消息 */
function locateMessage(messageId: number) {
  uni.navigateTo({
    url: buildConversationMessageUrl({
      type: conversationType.value,
      targetId: targetId.value,
      locateMessageId: messageId,
    }),
  })
}

/** 初始化 */
onShow(() => {
  active.value = true
})

/** 页面隐藏 */
onHide(() => {
  active.value = false
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar title="查找聊天内容" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />
    <!-- 历史消息 -->
    <MessageHistory
      :key="`${conversationType}:${targetId}`"
      :type="conversationType"
      :target-id="targetId"
      :title="title"
      :active="active"
      @locate="locateMessage"
    />
  </view>
</template>

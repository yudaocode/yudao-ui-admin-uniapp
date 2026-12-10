<!-- IM 聊天消息页 -->
<script lang="ts" setup>
import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'
import { ImConversationType } from '@/pages-im/utils/constants'
import { isPositiveId, parseId } from '@/utils/id'
import MessagePanel from './modules/message-panel.vue'

const props = defineProps<{
  targetId?: number | string
  type?: number | string
  locateMessageId?: number | string
  mentionMessageId?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const active = ref(false) // 页面是否可见
const invalidTargetPrompted = ref(false)
const conversationType = computed(() => Number(props.type || ImConversationType.PRIVATE))
const targetId = computed(() => parseId(props.targetId) as number) // 会话目标编号
const isTargetValid = computed(() => isPositiveId(targetId.value))
const locateMessageId = computed(() => props.locateMessageId ? parseId(props.locateMessageId) : undefined)
const mentionMessageId = computed(() => props.mentionMessageId ? parseId(props.mentionMessageId) : undefined)

/** 初始化 */
onShow(() => {
  active.value = true
  if (!isTargetValid.value && !invalidTargetPrompted.value) {
    invalidTargetPrompted.value = true
    toast.show('会话参数不完整')
  }
})

/** 页面隐藏 */
onHide(() => {
  active.value = false
})

/** 卸载 */
onUnload(() => {
  active.value = false
})
</script>

<template>
  <MessagePanel
    v-if="isTargetValid"
    :conversation-type="conversationType"
    :target-id="targetId"
    :locate-message-id="locateMessageId"
    :mention-message-id="mentionMessageId"
    :active="active"
  />
</template>

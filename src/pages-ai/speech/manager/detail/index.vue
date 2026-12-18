<!-- 语音管理详情页 -->
<script lang="ts" setup>
import type { AiSpeechRespVO } from '@/api/ai/speech'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteSpeech, getSpeech } from '@/api/ai/speech'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'

import SpeechDetailContent from '../../components/speech-detail-content.vue'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<AiSpeechRespVO>({} as AiSpeechRespVO)
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/speech/manager/index')
}

/** 加载详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  const data = await getSpeech(id)
  // 打开期间被删除时，后端返回空
  if (!data) {
    toast.warning('语音不存在或已删除')
    delay(handleBack)
    return
  }
  detailData.value = data
}

/** 删除语音 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定删除该语音吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteSpeech(id)
    toast.success('删除成功')
    uni.$emit('ai1:speech-manager:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="语音详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容：只查看 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <SpeechDetailContent :detail="detailData" show-user />
    </scroll-view>

    <!-- 底部操作按钮 -->
    <view v-if="hasAccessByCodes(['ai1:speech:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

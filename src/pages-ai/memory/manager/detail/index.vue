<!-- 长期记忆详情页 -->
<script lang="ts" setup>
import type { AiAgentMemoryRespVO } from '@/api/ai/memory'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteMemory, getMemory } from '@/api/ai/memory'
import { useAccess } from '@/hooks/useAccess'
import YdMarkdown from '@/pages-ai/components/yd-markdown/yd-markdown.vue'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<AiAgentMemoryRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/memory/manager/index')
}

/** 加载详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  detailData.value = await getMemory(id)
}

/** 编辑记忆 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-ai/memory/manager/form/index?id=${id}` })
}

/** 删除记忆 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '删除后将根据历史对话重新生成该记忆，是否确认删除？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteMemory(id)
    toast.success('删除成功')
    uni.$emit('ai1:memory:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:memory:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:memory:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="长期记忆详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="Agent" :value="detailData?.agentName || detailData?.agentId" />
      <wd-cell title="用户" :value="detailData?.userNickname || detailData?.userId" />
      <wd-cell title="已归档消息编号" :value="detailData?.lastMessageId" />
      <wd-cell title="更新时间" :value="formatDateTime(detailData?.updateTime)" />
    </wd-cell-group>

    <!-- 记忆内容 -->
    <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
      记忆内容
    </view>
    <view class="mx-24rpx rounded-12rpx bg-white p-24rpx">
      <YdMarkdown v-if="detailData?.content" :content="detailData.content" />
      <view v-else class="py-40rpx text-center text-26rpx text-[#999]">
        暂无记忆内容
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['ai1:memory:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['ai1:memory:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

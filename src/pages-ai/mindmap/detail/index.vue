<!-- 思维导图详情页 -->
<script lang="ts" setup>
import type { AiMindMapRespVO } from '@/api/ai/mindmap'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteMindMap, getMindMap } from '@/api/ai/mindmap'
import { useAccess } from '@/hooks/useAccess'
import TokenUsage from '@/pages-ai/components/token-usage.vue'
import YdMindMap from '@/pages-ai/components/yd-mind-map/yd-mind-map.vue'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const { hasAccessByCodes } = useAccess()
const detailData = ref<AiMindMapRespVO>()
const deleting = ref(false)

/** 返回思维导图页面 */
function handleBack() {
  navigateBackPlus('/pages-ai/mindmap/index')
}

/** 加载思维导图详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getMindMap(props.id)
  } finally {
    toast.close()
  }
}

/** 删除思维导图 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除这张思维导图吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteMindMap(props.id)
    toast.success('删除成功')
    uni.$emit('ai1:mind-map:reload')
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
      title="思维导图详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <view class="overflow-hidden rounded-16rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="生成主题" :value="detailData?.prompt" />
            <wd-cell title="平台">
              <dict-tag v-if="detailData?.platform" :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform" />
            </wd-cell>
            <wd-cell title="模型" :value="detailData?.model" />
            <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
          </wd-cell-group>
        </view>

        <!-- Token 用量 -->
        <view v-if="detailData" class="mt-24rpx">
          <TokenUsage
            :input-tokens="detailData.inputTokens"
            :output-tokens="detailData.outputTokens"
            :total-tokens="detailData.totalTokens"
          />
        </view>

        <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="mb-20rpx text-30rpx text-[#222] font-semibold">
            思维导图
          </view>
          <YdMindMap v-if="detailData?.generatedContent" :content="detailData.generatedContent" />
          <view v-else class="py-40rpx text-center text-26rpx text-[#999]">
            {{ detailData?.errorMessage || '暂无生成内容' }}
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作按钮 -->
    <view v-if="hasAccessByCodes(['ai1:mind-map:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除思维导图
        </wd-button>
      </view>
    </view>
  </view>
</template>

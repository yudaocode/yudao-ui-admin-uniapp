<!-- 图片识别记录详情页 -->
<script lang="ts" setup>
import type { AiOcrRespVO } from '@/api/ai1/ocr'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteOcr, getOcr } from '@/api/ai1/ocr'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { AiOcrStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import { formatOcrDuration } from '../../constants'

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
const detailData = ref<Partial<AiOcrRespVO>>({})
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/ocr/manager/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  let data: AiOcrRespVO | null
  try {
    toast.loading('加载中...')
    data = await getOcr(Number(props.id))
  } finally {
    toast.close()
  }
  // 打开期间被删除时，后端返回空
  if (!data) {
    toast.warning('识别记录不存在或已删除')
    delay(handleBack)
    return
  }
  detailData.value = data
}

/** 删除识别记录：图片文件不随记录删除 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定删除该识别记录吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteOcr(Number(props.id))
    toast.success('删除成功')
    uni.$emit('ai1:ocr:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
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
      title="识别详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容：只查看，不提供重新识别 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <view class="overflow-hidden rounded-16rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="编号" :value="detailData.id || '-'" />
            <wd-cell title="用户" :value="detailData.userNickname || '-'" />
            <wd-cell title="状态">
              <wd-tag v-if="detailData.status !== undefined" :type="detailData.status === AiOcrStatusEnum.SUCCESS ? 'success' : 'danger'">
                {{ detailData.status === AiOcrStatusEnum.SUCCESS ? '识别成功' : '识别失败' }}
              </wd-tag>
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="平台">
              <dict-tag v-if="detailData.platform" :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="模型" :value="detailData.modelName || detailData.model || '-'" />
            <wd-cell title="耗时" :value="formatOcrDuration(detailData.duration)" />
            <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
            <wd-cell title="更新时间" :value="formatDateTime(detailData.updateTime) || '-'" />
            <wd-cell title="文件名" :value="detailData.fileName || '-'" />
            <wd-cell v-if="detailData.status === AiOcrStatusEnum.FAIL" title="失败原因">
              <text class="break-all text-[#f5222d]">{{ detailData.errorMessage || '-' }}</text>
            </wd-cell>
          </wd-cell-group>
        </view>

        <!-- 图片 -->
        <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
            图片
          </view>
          <view v-if="detailData.imageUrl" class="flex justify-center">
            <wd-img :src="detailData.imageUrl" width="100%" height="400rpx" mode="aspectFit" enable-preview />
          </view>
          <view v-else class="py-24rpx text-center text-26rpx text-[#999]">
            -
          </view>
        </view>

        <!-- 识别原文 -->
        <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
            识别原文
          </view>
          <text v-if="detailData.originalText" user-select class="whitespace-pre-wrap break-all text-26rpx text-[#333] leading-40rpx">
            {{ detailData.originalText }}
          </text>
          <view v-else class="py-24rpx text-center text-26rpx text-[#999]">
            -
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作按钮 -->
    <view v-if="hasAccessByCodes(['ai1:ocr:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

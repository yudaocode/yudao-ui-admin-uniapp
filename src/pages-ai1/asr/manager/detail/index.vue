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
            <wd-cell title="编号" :value="formData.id || '-'" />
            <wd-cell title="用户" :value="formData.userNickname || '-'" />
            <wd-cell title="状态">
              <wd-tag v-if="formData.status !== undefined" :type="formData.status === AiAsrStatusEnum.SUCCESS ? 'success' : 'danger'">
                {{ formData.status === AiAsrStatusEnum.SUCCESS ? '识别成功' : '识别失败' }}
              </wd-tag>
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="平台">
              <dict-tag v-if="formData.platform" :type="DICT_TYPE.AI_PLATFORM" :value="formData.platform" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="模型" :value="formData.modelName || formData.model || '-'" />
            <wd-cell title="耗时" :value="formatAsrDuration(formData.duration)" />
            <wd-cell title="创建时间" :value="formatDateTime(formData.createTime) || '-'" />
            <wd-cell title="更新时间" :value="formatDateTime(formData.updateTime) || '-'" />
            <wd-cell title="文件名" :value="formData.fileName || '-'" />
            <wd-cell v-if="formData.status === AiAsrStatusEnum.FAIL" title="失败原因">
              <text class="break-all text-[#f5222d]">{{ formData.errorMessage || '-' }}</text>
            </wd-cell>
          </wd-cell-group>
        </view>

        <!-- 音频 -->
        <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
            音频
          </view>
          <AsrAudioPlayer v-if="formData.audioUrl" :src="formData.audioUrl" :name="formData.fileName" />
          <view v-else class="py-24rpx text-center text-26rpx text-[#999]">
            -
          </view>
        </view>

        <!-- 识别原文 -->
        <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
            识别原文
          </view>
          <text v-if="formData.originalText" user-select class="whitespace-pre-wrap break-all text-26rpx text-[#333] leading-40rpx">
            {{ formData.originalText }}
          </text>
          <view v-else class="py-24rpx text-center text-26rpx text-[#999]">
            -
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作按钮 -->
    <view v-if="hasAccessByCodes(['ai1:asr:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiAsrRespVO } from '@/api/ai1/asr'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'
import { deleteAsr, getAsr } from '@/api/ai1/asr'
import { useAccess } from '@/hooks/useAccess'
import { formatAsrDuration } from '@/pages-ai1/utils/format'
import { delay, navigateBackPlus } from '@/utils'
import { AiAsrStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import AsrAudioPlayer from '../../components/asr-audio-player.vue'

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
const formData = ref<Partial<AiAsrRespVO>>({}) // 详情数据
const deleting = ref(false) // 删除状态

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/asr/manager/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  let data: AiAsrRespVO | null
  try {
    toast.loading('加载中...')
    data = await getAsr(Number(props.id))
  } finally {
    toast.close()
  }
  // 打开期间被删除时，后端返回空
  if (!data) {
    toast.warning('识别记录不存在或已删除')
    delay(handleBack)
    return
  }
  formData.value = data
}

/** 删除识别记录：音频文件不随记录删除 */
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
    await deleteAsr(Number(props.id))
    toast.success('删除成功')
    uni.$emit('ai1:asr:reload')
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

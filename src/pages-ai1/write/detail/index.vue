<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="作文详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <view class="overflow-hidden rounded-16rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="写作类型">
              <dict-tag v-if="formData?.type != null" :type="DICT_TYPE.AI_WRITE_TYPE" :value="formData.type" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="生成内容提示" :value="formData?.prompt || '-'" />
            <wd-cell v-if="formData?.originalContent" title="原文" :value="formData.originalContent" />
            <wd-cell title="长度">
              <dict-tag v-if="formData?.length != null" :type="DICT_TYPE.AI_WRITE_LENGTH" :value="formData.length" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="格式">
              <dict-tag v-if="formData?.format != null" :type="DICT_TYPE.AI_WRITE_FORMAT" :value="formData.format" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="语气">
              <dict-tag v-if="formData?.tone != null" :type="DICT_TYPE.AI_WRITE_TONE" :value="formData.tone" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="语言">
              <dict-tag v-if="formData?.language != null" :type="DICT_TYPE.AI_WRITE_LANGUAGE" :value="formData.language" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell v-if="formData?.sceneParams" title="场景参数" :value="formatWriteSceneParams(formData.sceneParams) || '-'" />
            <wd-cell title="创建时间" :value="formatDateTime(formData?.createTime) || '-'" />
          </wd-cell-group>
        </view>

        <!-- Token 用量 -->
        <view v-if="formData" class="mt-24rpx">
          <TokenUsage
            :input-tokens="formData.inputTokens"
            :output-tokens="formData.outputTokens"
            :total-tokens="formData.totalTokens"
          />
        </view>

        <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="mb-20rpx text-30rpx text-[#222] font-semibold">
            生成内容
          </view>
          <text v-if="formData?.generatedContent" selectable class="whitespace-pre-wrap text-28rpx text-[#333] leading-46rpx">
            {{ formData.generatedContent }}
          </text>
          <view v-else class="py-40rpx text-center text-26rpx text-[#999]">
            {{ formData?.errorMessage || '暂无生成内容' }}
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除作文
        </wd-button>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiWriteRespVO } from '@/api/ai1/write'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { deleteWrite, getWrite } from '@/api/ai1/write'
import TokenUsage from '@/pages-ai1/components/token-usage.vue'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatWriteSceneParams } from '../constants'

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
const formData = ref<AiWriteRespVO>() // 详情数据
const deleting = ref(false) // 删除状态

/** 返回写作页面 */
function handleBack() {
  navigateBackPlus('/pages-ai1/write/index')
}

/** 加载作文详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    formData.value = await getWrite(props.id)
  } finally {
    toast.close()
  }
}

/** 删除作文 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除这篇作文吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteWrite(props.id)
    toast.success('删除成功')
    uni.$emit('ai1:write:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

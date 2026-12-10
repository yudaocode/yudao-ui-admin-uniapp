<!-- 写作管理详情页 -->
<script lang="ts" setup>
import type { AiWriteRespVO } from '@/api/ai1/write'
import type { UserSimpleRespVO } from '@/api/system/user'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteWrite, getWrite } from '@/api/ai1/write'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { formatTokenCount } from '@/pages-ai1/utils/format'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import { formatWriteSceneParams } from '../../constants'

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
const detailData = ref<AiWriteRespVO>()
const deleting = ref(false)
const userList = ref<UserSimpleRespVO[]>([])

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/write/manager/index')
}

/** 加载写作详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getWrite(props.id)
  } finally {
    toast.close()
  }
}

/** 删除写作记录 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该写作记录吗？',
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

/** 获取用户昵称 */
function getUserName(userId?: number) {
  return userList.value.find(user => user.id === userId)?.nickname || String(userId || '-')
}

/** 初始化 */
onMounted(async () => {
  await Promise.all([
    getDetail(),
    getSimpleUserList().then(data => userList.value = data),
  ])
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="写作详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <view class="overflow-hidden rounded-16rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="编号" :value="detailData?.id || '-'" />
            <wd-cell title="用户" :value="getUserName(detailData?.userId)" />
            <wd-cell title="写作类型">
              <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.AI_WRITE_TYPE" :value="detailData.type" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="生成内容提示" :value="detailData?.prompt || '-'" />
            <wd-cell v-if="detailData?.originalContent" title="原文" :value="detailData.originalContent" />
            <wd-cell title="长度">
              <dict-tag v-if="detailData?.length != null" :type="DICT_TYPE.AI_WRITE_LENGTH" :value="detailData.length" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="格式">
              <dict-tag v-if="detailData?.format != null" :type="DICT_TYPE.AI_WRITE_FORMAT" :value="detailData.format" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="语气">
              <dict-tag v-if="detailData?.tone != null" :type="DICT_TYPE.AI_WRITE_TONE" :value="detailData.tone" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="语言">
              <dict-tag v-if="detailData?.language != null" :type="DICT_TYPE.AI_WRITE_LANGUAGE" :value="detailData.language" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell v-if="detailData?.sceneParams" title="场景参数" :value="formatWriteSceneParams(detailData.sceneParams) || '-'" />
            <wd-cell title="平台">
              <dict-tag v-if="detailData?.platform" :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="模型" :value="detailData?.model || '-'" />
            <wd-cell title="输入 Token" :value="formatTokenCount(detailData?.inputTokens)" />
            <wd-cell title="输出 Token" :value="formatTokenCount(detailData?.outputTokens)" />
            <wd-cell title="合计 Token" :value="formatTokenCount(detailData?.totalTokens)" />
            <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
          </wd-cell-group>
        </view>

        <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="mb-20rpx text-30rpx text-[#222] font-semibold">
            生成内容
          </view>
          <text v-if="detailData?.generatedContent" selectable class="whitespace-pre-wrap text-28rpx text-[#333] leading-46rpx">
            {{ detailData.generatedContent }}
          </text>
          <view v-else class="py-40rpx text-center text-26rpx text-[#999]">
            {{ detailData?.errorMessage || '暂无生成内容' }}
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作按钮 -->
    <view v-if="hasAccessByCodes(['ai1:write:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

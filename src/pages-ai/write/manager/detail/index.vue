<!-- 写作管理详情页 -->
<script lang="ts" setup>
import type { AiWriteRespVO } from '@/api/ai/write'
import type { UserSimpleRespVO } from '@/api/system/user'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteWrite, getWrite } from '@/api/ai/write'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { formatTokenCount, formatWriteSceneParams } from '@/pages-ai/utils'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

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
  navigateBackPlus('/pages-ai/write/manager/index')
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
  const id = parseId(props.id)
  if (!id) {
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
    await deleteWrite(id)
    toast.success('删除成功')
    uni.$emit('ai1:write:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 获取用户昵称 */
function getUserName(userId?: number) {
  return userList.value.find(user => user.id === userId)?.nickname || userId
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
    <!-- 导航栏 -->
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
            <wd-cell title="编号" :value="detailData?.id" />
            <wd-cell title="用户" :value="getUserName(detailData?.userId)" />
            <wd-cell title="写作类型">
              <dict-tag :type="DICT_TYPE.AI_WRITE_TYPE" :value="detailData?.type" />
            </wd-cell>
            <wd-cell title="生成内容提示" :value="detailData?.prompt" />
            <wd-cell v-if="detailData?.originalContent" title="原文" :value="detailData.originalContent" />
            <wd-cell title="长度">
              <dict-tag :type="DICT_TYPE.AI_WRITE_LENGTH" :value="detailData?.length" />
            </wd-cell>
            <wd-cell title="格式">
              <dict-tag :type="DICT_TYPE.AI_WRITE_FORMAT" :value="detailData?.format" />
            </wd-cell>
            <wd-cell title="语气">
              <dict-tag :type="DICT_TYPE.AI_WRITE_TONE" :value="detailData?.tone" />
            </wd-cell>
            <wd-cell title="语言">
              <dict-tag :type="DICT_TYPE.AI_WRITE_LANGUAGE" :value="detailData?.language" />
            </wd-cell>
            <wd-cell v-if="detailData?.sceneParams" title="场景参数" :value="formatWriteSceneParams(detailData.sceneParams)" />
            <wd-cell title="平台">
              <dict-tag v-if="detailData?.platform" :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform" />
            </wd-cell>
            <wd-cell title="模型" :value="detailData?.model" />
            <wd-cell title="输入 Token" :value="formatTokenCount(detailData?.inputTokens)" />
            <wd-cell title="输出 Token" :value="formatTokenCount(detailData?.outputTokens)" />
            <wd-cell title="合计 Token" :value="formatTokenCount(detailData?.totalTokens)" />
            <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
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
    <view v-if="hasAccessByCodes(['ai:write:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

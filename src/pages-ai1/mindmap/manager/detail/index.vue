<!-- 思维导图管理详情页 -->
<script lang="ts" setup>
import type { AiMindMapRespVO } from '@/api/ai1/mindmap'
import type { UserSimpleRespVO } from '@/api/system/user'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteMindMap, getMindMap } from '@/api/ai1/mindmap'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import YdMindMap from '@/pages-ai1/components/yd-mind-map/yd-mind-map.vue'
import { formatTokenCount } from '@/pages-ai1/utils/format'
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

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<AiMindMapRespVO>()
const deleting = ref(false)
const userList = ref<UserSimpleRespVO[]>([])

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/mindmap/manager/index')
}

/** 加载导图详情 */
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

/** 删除导图记录 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该导图记录吗？',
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
      title="导图详情"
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
            <wd-cell title="生成主题" :value="detailData?.prompt || '-'" />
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
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

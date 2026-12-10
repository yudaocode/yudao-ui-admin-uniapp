<!-- 视频列表页 -->
<script lang="ts" setup>
import type { AiVideoRespVO } from '@/api/ai1/video'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getVideoPage, updateVideo } from '@/api/ai1/video'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { AiVideoStatusEnum, DICT_TYPE, isAiVideoRunning } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiVideoRespVO[]>([])
const pagingRef = ref<any>()
const queryParams = ref<Record<string, any>>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询视频列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getVideoPage(params)
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: Record<string, any>) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看视频详情 */
function handleDetail(item: AiVideoRespVO) {
  uni.navigateTo({
    url: `/pages-ai1/video/manager/detail/index?id=${item.id}`,
  })
}

/** 公开 / 不公开：已公开的作品不论当前状态都可撤回，未公开的作品需生成成功才能公开 */
async function handlePublicStatus(item: AiVideoRespVO) {
  const publicStatus = !item.publicStatus
  try {
    await dialog.confirm({ title: '提示', msg: `确认要将该视频设为【${publicStatus ? '公开' : '不公开'}】吗？` })
  } catch {
    return
  }
  await updateVideo({ id: item.id, publicStatus })
  toast.success('更新成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:video:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:video:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="视频生成管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 视频列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无视频记录"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="flex gap-20rpx">
            <view class="relative h-120rpx w-160rpx shrink-0 overflow-hidden rounded-8rpx bg-[#f5f5f5]">
              <wd-img v-if="item.coverUrl" :src="item.coverUrl" width="160rpx" height="120rpx" mode="aspectFill" />
              <view v-else class="h-full w-full flex items-center justify-center">
                <wd-icon name="video-camera" size="48rpx" color="#bbb" />
              </view>
              <view v-if="isAiVideoRunning(item.status)" class="absolute inset-0 flex items-center justify-center bg-white/70">
                <wd-loading size="36rpx" />
              </view>
            </view>
            <view class="min-w-0 flex-1">
              <view class="flex items-start justify-between gap-16rpx">
                <view class="line-clamp-2 min-w-0 flex-1 text-28rpx text-[#333] font-semibold">
                  {{ item.prompt || `#${item.id}` }}
                </view>
                <dict-tag :type="DICT_TYPE.AI_VIDEO_STATUS" :value="item.status" />
              </view>
              <view class="mt-8rpx flex flex-wrap items-center gap-8rpx text-24rpx text-[#999]">
                <dict-tag :type="DICT_TYPE.AI_VIDEO_TYPE" :value="item.type" />
                <dict-tag :type="DICT_TYPE.AI_PLATFORM" :value="item.platform" />
                <text>{{ item.model || '-' }}</text>
              </view>
            </view>
          </view>
          <view class="mt-12rpx text-24rpx text-[#999]">
            用户：{{ item.userNickname || '-' }} · {{ item.duration ? `${item.duration} 秒` : '-' }} · {{ item.publicStatus ? '已公开' : '未公开' }}
          </view>
          <view v-if="isAiVideoRunning(item.status)" class="mt-16rpx">
            <wd-progress :percentage="item.progress || 0" />
          </view>
          <view v-if="item.status === AiVideoStatusEnum.FAIL" class="line-clamp-2 mt-12rpx text-24rpx text-[#f5222d]">
            {{ item.errorMessage || '-' }}
          </view>
          <view class="mt-12rpx text-22rpx text-[#999]">
            #{{ item.id }} · {{ formatDateTime(item.createTime) }}
          </view>
          <view v-if="hasAccessByCodes(['ai1:video:update'])" class="mt-16rpx flex justify-end" @click.stop>
            <wd-button
              size="small"
              variant="plain"
              :type="item.publicStatus ? 'warning' : 'success'"
              :disabled="!item.publicStatus && item.status !== AiVideoStatusEnum.SUCCESS"
              @click="handlePublicStatus(item)"
            >
              {{ item.publicStatus ? '不公开' : '公开' }}
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

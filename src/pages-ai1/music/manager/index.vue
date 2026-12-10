<!-- 音乐列表页 -->
<script lang="ts" setup>
import type { AiMusicRespVO } from '@/api/ai1/music'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getMusicPage, updateMusic } from '@/api/ai1/music'
import { useAccess } from '@/hooks/useAccess'
import { formatMusicDuration, getMusicTitle } from '@/pages-ai1/utils/format'
import { navigateBackPlus } from '@/utils'
import { AiMusicStatusEnum, DICT_TYPE, isAiMusicRunning } from '@/utils/constants'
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
const list = ref<AiMusicRespVO[]>([])
const pagingRef = ref<any>()
const queryParams = ref<Record<string, any>>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询音乐列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getMusicPage(params)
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

/** 查看音乐详情 */
function handleDetail(item: AiMusicRespVO) {
  uni.navigateTo({
    url: `/pages-ai1/music/manager/detail/index?id=${item.id}`,
  })
}

/** 公开 / 不公开：已公开的作品不论当前状态都可撤回，未公开的作品需生成成功才能公开 */
async function handlePublicStatus(item: AiMusicRespVO) {
  const publicStatus = !item.publicStatus
  try {
    await dialog.confirm({ title: '提示', msg: `确认要将该音乐设为【${publicStatus ? '公开' : '不公开'}】吗？` })
  } catch {
    return
  }
  await updateMusic({ id: item.id, publicStatus })
  toast.success('更新成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:music:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:music:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="音乐生成管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 音乐列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无音乐记录"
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
            <view class="relative h-120rpx w-120rpx shrink-0 overflow-hidden rounded-8rpx bg-[#f5f5f5]">
              <wd-img v-if="item.coverUrl" :src="item.coverUrl" width="120rpx" height="120rpx" mode="aspectFill" />
              <view v-else class="h-full w-full flex items-center justify-center">
                <wd-icon name="headset" size="48rpx" color="#bbb" />
              </view>
              <view v-if="isAiMusicRunning(item.status)" class="absolute inset-0 flex items-center justify-center bg-white/70">
                <wd-loading size="36rpx" />
              </view>
            </view>
            <view class="min-w-0 flex-1">
              <view class="flex items-start justify-between gap-16rpx">
                <view class="truncate text-30rpx text-[#333] font-semibold">
                  {{ getMusicTitle(item.title) }}
                </view>
                <dict-tag :type="DICT_TYPE.AI_MUSIC_STATUS" :value="item.status" />
              </view>
              <view class="mt-8rpx flex flex-wrap items-center gap-8rpx text-24rpx text-[#999]">
                <dict-tag :type="DICT_TYPE.AI_GENERATE_MODE" :value="item.generateMode" />
                <text>{{ item.model || '-' }}</text>
                <text>· {{ formatMusicDuration(item.duration) }}</text>
              </view>
              <view class="mt-8rpx text-24rpx text-[#999]">
                用户：{{ item.userNickname || '-' }} · 播放 {{ item.playCount ?? 0 }} · {{ item.publicStatus ? '已公开' : '未公开' }}
              </view>
            </view>
          </view>
          <view v-if="isAiMusicRunning(item.status)" class="mt-16rpx">
            <wd-progress :percentage="item.progress || 0" />
          </view>
          <view v-if="item.status === AiMusicStatusEnum.FAIL" class="line-clamp-2 mt-12rpx text-24rpx text-[#f5222d]">
            {{ item.errorMessage || '-' }}
          </view>
          <view class="mt-12rpx text-22rpx text-[#999]">
            {{ formatDateTime(item.createTime) }}
          </view>
          <view v-if="hasAccessByCodes(['ai1:music:update'])" class="mt-16rpx flex justify-end" @click.stop>
            <wd-button
              size="small"
              variant="plain"
              :type="item.publicStatus ? 'warning' : 'success'"
              :disabled="!item.publicStatus && item.status !== AiMusicStatusEnum.SUCCESS"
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

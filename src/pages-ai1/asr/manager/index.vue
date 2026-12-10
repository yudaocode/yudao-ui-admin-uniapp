<!-- 语音识别记录列表页 -->
<script lang="ts" setup>
import type { AiAsrRespVO } from '@/api/ai1/asr'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getAsrPage } from '@/api/ai1/asr'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'
import { formatAsrDuration } from '@/pages-ai1/utils/format'
import { navigateBackPlus } from '@/utils'
import { AiAsrStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<AiAsrRespVO[]>([])
const pagingRef = ref<any>()
const queryParams = ref<Record<string, any>>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询识别记录列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getAsrPage(params)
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

/** 查看识别详情 */
function handleDetail(item: AiAsrRespVO) {
  uni.navigateTo({ url: `/pages-ai1/asr/manager/detail/index?id=${item.id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:asr:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:asr:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="语音识别管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 识别记录列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无识别记录"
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
            <view class="h-96rpx w-96rpx flex shrink-0 items-center justify-center rounded-8rpx bg-[#e8f3ff]">
              <wd-icon name="sound" size="48rpx" color="#1677ff" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="flex items-center justify-between gap-12rpx">
                <text class="truncate text-28rpx text-[#333] font-semibold">{{ item.fileName || '-' }}</text>
                <wd-tag :type="item.status === AiAsrStatusEnum.SUCCESS ? 'success' : 'danger'" class="shrink-0">
                  {{ item.status === AiAsrStatusEnum.SUCCESS ? '识别成功' : '识别失败' }}
                </wd-tag>
              </view>
              <view class="mt-8rpx flex items-center gap-12rpx text-24rpx text-[#999]">
                <text>用户：{{ item.userNickname || '-' }}</text>
                <dict-tag :type="DICT_TYPE.AI_PLATFORM" :value="item.platform" />
              </view>
              <view class="mt-8rpx truncate text-24rpx text-[#999]">
                模型：{{ item.modelName || item.model || '-' }} · 耗时：{{ formatAsrDuration(item.duration) }}
              </view>
            </view>
          </view>
          <view v-if="item.status === AiAsrStatusEnum.FAIL" class="line-clamp-2 mt-12rpx break-all text-24rpx text-[#f5222d]">
            {{ item.errorMessage || '-' }}
          </view>
          <view v-else class="line-clamp-2 mt-12rpx whitespace-pre-wrap break-all text-24rpx text-[#666]">
            {{ item.originalText || '-' }}
          </view>
          <view class="mt-12rpx text-22rpx text-[#999]">
            {{ formatDateTime(item.createTime) }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

<!-- 图片识别记录列表页 -->
<script lang="ts" setup>
import type { AiOcrRespVO } from '@/api/ai1/ocr'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getOcrPage } from '@/api/ai1/ocr'
import { navigateBackPlus } from '@/utils'
import { AiOcrStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

import { formatOcrDuration } from '../constants'
import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<AiOcrRespVO[]>([])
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
    const data = await getOcrPage(params)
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
function handleDetail(item: AiOcrRespVO) {
  uni.navigateTo({ url: `/pages-ai1/ocr/manager/detail/index?id=${item.id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:ocr:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:ocr:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="图片识别管理"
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
            <view class="shrink-0">
              <wd-img :src="item.imageUrl" width="120rpx" height="120rpx" radius="8rpx" mode="aspectFill" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="flex items-center justify-between gap-12rpx">
                <text class="truncate text-28rpx text-[#333] font-semibold">{{ item.fileName || '-' }}</text>
                <wd-tag :type="item.status === AiOcrStatusEnum.SUCCESS ? 'success' : 'danger'" class="shrink-0">
                  {{ item.status === AiOcrStatusEnum.SUCCESS ? '识别成功' : '识别失败' }}
                </wd-tag>
              </view>
              <view class="mt-8rpx flex items-center gap-12rpx text-24rpx text-[#999]">
                <text>用户：{{ item.userNickname || '-' }}</text>
                <dict-tag :type="DICT_TYPE.AI_PLATFORM" :value="item.platform" />
              </view>
              <view class="mt-8rpx truncate text-24rpx text-[#999]">
                模型：{{ item.modelName || item.model || '-' }} · 耗时：{{ formatOcrDuration(item.duration) }}
              </view>
            </view>
          </view>
          <view v-if="item.status === AiOcrStatusEnum.FAIL" class="line-clamp-2 mt-12rpx break-all text-24rpx text-[#f5222d]">
            {{ item.errorMessage || '-' }}
          </view>
          <view class="mt-12rpx text-22rpx text-[#999]">
            {{ formatDateTime(item.createTime) }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

<!-- 流程任务管理列表页 -->
<script lang="ts" setup>
import type { BpmTaskPageReqVO, BpmTaskRespVO } from '@/api/bpm/task'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getTaskManagerPage } from '@/api/bpm/task'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<BpmTaskRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<BpmTaskRespVO>>() // 分页组件引用
const queryParams = ref<BpmTaskPageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getTaskManagerPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: BpmTaskPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看任务所属的流程实例详情 */
function handleDetail(item: BpmTaskRespVO) {
  if (item.processInstance?.id) {
    uni.navigateTo({ url: `/pages-bpm/processInstance/detail/index?id=${item.processInstance.id}` })
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('bpm:task:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('bpm:task:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="任务管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无任务"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between">
              <view class="mr-16rpx flex-1">
                <view class="line-clamp-1 text-32rpx text-[#333] font-semibold">
                  {{ item.processInstance?.name || '-' }}
                </view>
                <view class="mt-8rpx text-24rpx text-[#999]">
                  当前任务：{{ item.name }}
                </view>
              </view>
              <dict-tag :type="DICT_TYPE.BPM_TASK_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center">
              <view class="mr-8rpx h-48rpx w-48rpx flex items-center justify-center rounded-full bg-[#1890ff] text-20rpx text-white">
                {{ item.processInstance?.startUser?.nickname?.[0] || '?' }}
              </view>
              <view class="flex-1">
                <view class="text-28rpx text-[#333]">
                  发起人：{{ item.processInstance?.startUser?.nickname || '-' }}
                </view>
                <view class="text-24rpx text-[#999]">
                  审批人：{{ item.assigneeUser?.nickname || '-' }}
                </view>
              </view>
            </view>
            <view class="rounded-8rpx bg-[#f7f8f9] p-16rpx">
              <view class="mb-8rpx flex items-center justify-between text-26rpx">
                <text class="text-[#999]">任务开始时间</text>
                <text class="text-[#333]">{{ formatDateTime(item.createTime) }}</text>
              </view>
              <view v-if="item.endTime" class="mb-8rpx flex items-center justify-between text-26rpx">
                <text class="text-[#999]">任务结束时间</text>
                <text class="text-[#333]">{{ formatDateTime(item.endTime) }}</text>
              </view>
              <view v-if="item.reason" class="flex items-center justify-between text-26rpx">
                <text class="text-[#999]">审批建议</text>
                <text class="line-clamp-1 ml-16rpx flex-1 text-right text-[#333]">{{ item.reason }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

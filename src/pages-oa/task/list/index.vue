<!-- 任务列表页 -->
<script lang="ts" setup>
import type { OaTaskPageReqVO, OaTaskRespVO } from '@/api/oa/task'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getPublishedTaskPage } from '@/api/oa/task'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { getTaskStatusProgress } from '@/pages-oa/utils'

import SearchForm from '../components/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<OaTaskRespVO[]>([])
const pagingRef = ref<ZPagingRef<OaTaskRespVO>>()
const queryParams = ref<OaTaskPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getPublishedTaskPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: OaTaskPageReqVO) {
  queryParams.value = { ...data }
  reload()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 重新加载 */
function reload() {
  pagingRef.value?.reload()
}

/** 新增任务 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-oa/task/form/index',
  })
}

/** 查看详情 */
function handleDetail(item: OaTaskRespVO) {
  uni.navigateTo({
    url: `/pages-oa/task/detail/index?id=${item.id}&scene=published`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:task:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:task:reload', reload)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="我发布的"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 任务列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无任务数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white"
          @click="handleDetail(item)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between gap-12rpx">
              <text class="line-clamp-1 min-w-0 flex-1 text-32rpx text-[#333] font-semibold">
                <text v-if="item.top" class="mr-8rpx text-24rpx text-[#f5222d]">[置顶]</text>{{ item.title }}
              </text>
              <dict-tag :type="DICT_TYPE.OA_TASK_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">任务类型：</text>
              <dict-tag :type="DICT_TYPE.OA_TASK_TYPE" :value="item.type" />
              <text v-if="item.canceled" class="ml-16rpx text-[#f5222d]">已取消</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">任务周期：</text>
              <text>{{ formatDate(item.startTime) }} 至 {{ formatDate(item.endTime) }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">任务进度：</text>
              <view class="min-w-0 flex-1">
                <wd-progress :percentage="getTaskStatusProgress(item.status)" />
              </view>
            </view>
            <view v-if="item.receivers?.length" class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">接收人：</text>
              <text class="line-clamp-1 min-w-0 flex-1">{{ item.receivers.map(receiver => receiver.userName).join('、') }}</text>
            </view>
            <view class="flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">发布时间：</text>
              <text>{{ formatDateTime(item.publishTime) }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['oa:task:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>

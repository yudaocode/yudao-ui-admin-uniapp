<script lang="ts" setup>
import type { JobPageReqVO, JobRespVO } from '@/api/infra/job'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, onUnmounted, ref } from 'vue'

import { getJobPage, syncJob } from '@/api/infra/job'
import { useAccess } from '@/hooks/useAccess'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './job-search-form.vue'

const emit = defineEmits<{
  viewLog: [jobId: number]
}>()

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const list = ref<JobRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<JobRespVO>>() // 分页组件引用
const queryParams = ref<JobPageReqVO>({}) // 查询参数
const syncing = ref(false) // 同步中

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getJobPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: JobPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增定时任务 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-infra/job/job/form/index',
  })
}

/** 查看定时任务详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-infra/job/job/detail/index?id=${id}`,
  })
}

/** 查看调度日志 */
function handleViewLog(item: JobRespVO) {
  emit('viewLog', item.id)
}

/** 同步任务 */
async function handleSync() {
  syncing.value = true
  try {
    await syncJob()
    toast.success('同步成功')
    handleRefresh()
  } finally {
    syncing.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('infra:job:reload', handleRefresh)
})

/** 卸载 */
onUnmounted(() => {
  uni.$off('infra:job:reload', handleRefresh)
})
</script>

<template>
  <view class="h-full min-h-0 flex flex-col">
    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 同步任务 -->
    <view v-if="hasAccessByCodes(['infra:job:create'])" class="flex justify-end bg-white px-24rpx py-16rpx">
      <wd-button type="success" size="small" :loading="syncing" @click="handleSync">
        同步任务
      </wd-button>
    </view>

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
      empty-view-text="暂无定时任务数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between">
              <view class="text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <dict-tag :type="DICT_TYPE.INFRA_JOB_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">处理器名称：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.handlerName }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">处理器参数：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.handlerParam }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">CRON 表达式：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.cronExpression }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">创建时间：</text>
              <text>{{ formatDateTime(item.createTime) }}</text>
            </view>
            <!-- 查看日志按钮 -->
            <view class="flex justify-end -mt-8">
              <wd-button size="small" type="info" @click.stop="handleViewLog(item)">
                调度日志
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['infra:job:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>

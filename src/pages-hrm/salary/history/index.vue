<!-- 历史工资表列表页 -->
<script lang="ts" setup>
import type { HrmSalaryMonthRecordPageReqVO, HrmSalaryMonthRecordRespVO } from '@/api/hrm/salary/month-record'

import { ref } from 'vue'

import { getSalaryMonthRecordPage } from '@/api/hrm/salary/month-record'
import { HrmSalaryMonthStatus } from '@/utils/constants'
import { formatHrmYearMonth } from '@/pages-hrm/utils'
import { navigateBackPlus } from '@/utils'
import { formatYuan } from '@/utils/number'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<HrmSalaryMonthRecordRespVO[]>([]) // 历史工资表列表
const pagingRef = ref<ZPagingRef<HrmSalaryMonthRecordRespVO>>()
const queryParams = ref<HrmSalaryMonthRecordPageReqVO>({
  year: new Date().getFullYear(),
}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSalaryMonthRecordPage({
      pageNo,
      pageSize,
      year: queryParams.value.year,
      status: HrmSalaryMonthStatus.HISTORY,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: HrmSalaryMonthRecordPageReqVO) {
  queryParams.value = {
    year: data?.year ?? new Date().getFullYear(),
  }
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

/** 查看详情 */
function handleDetail(item: HrmSalaryMonthRecordRespVO) {
  if (!item.id) {
    return
  }
  uni.navigateTo({
    url: `/pages-hrm/salary/history/detail/index?id=${item.id}`,
  })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="历史工资"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 历史工资表列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无历史工资表"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.title }}
            </view>
            <view class="shrink-0 text-26rpx text-[#999]">
              {{ formatHrmYearMonth(item.year, item.month) }}
            </view>
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">计薪人数：</text>{{ item.employeeCount ?? 0 }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">应发工资：</text>{{ formatYuan(item.expectedPaySalary) }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">实发工资：</text>{{ formatYuan(item.realPaySalary) }}
          </view>
          <view class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">个税总额：</text>{{ formatYuan(item.personalTax) }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

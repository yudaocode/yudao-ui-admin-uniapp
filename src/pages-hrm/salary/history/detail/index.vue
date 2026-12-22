<!-- 历史工资表详情页 -->
<script lang="ts" setup>
import type { HrmSalaryMonthRecordRespVO } from '@/api/hrm/salary/month-record'
import type { HrmSalaryMonthEmployeeRecordPageReqVO, HrmSalaryMonthEmployeeRecordRespVO } from '@/api/hrm/salary/month-record/employee'

import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSalaryMonthRecord } from '@/api/hrm/salary/month-record'
import { getSalaryMonthEmployeeRecordPage } from '@/api/hrm/salary/month-record/employee'
import { HrmSalaryMonthStatus } from '@/utils/constants'
import { formatHrmYearMonth } from '@/pages-hrm/utils'
import { delay, navigateBackPlus } from '@/utils'
import { formatYuan } from '@/utils/number'

import SearchForm from '../../month-record/components/search-form.vue'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<Partial<HrmSalaryMonthRecordRespVO>>({}) // 历史工资表
const list = ref<HrmSalaryMonthEmployeeRecordRespVO[]>([]) // 员工列表
const pagingRef = ref<ZPagingRef<HrmSalaryMonthEmployeeRecordRespVO>>()
const queryParams = ref<Omit<HrmSalaryMonthEmployeeRecordPageReqVO, 'monthRecordId'>>({
  employeeName: undefined,
  jobNumber: undefined,
  deptId: undefined,
}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-hrm/salary/history/index')
}

/** 加载工资表详情 */
async function getDetail() {
  if (!props.id) {
    toast.warning('参数错误，历史工资表不能为空！')
    return delay(handleBack)
  }
  const data = await getSalaryMonthRecord(props.id)
  if (!data || data.status !== HrmSalaryMonthStatus.HISTORY) {
    toast.warning('历史工资表不存在')
    return delay(handleBack)
  }
  detailData.value = data
  reload()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  if (!detailData.value.id) {
    pagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const data = await getSalaryMonthEmployeeRecordPage({
      pageNo,
      pageSize,
      monthRecordId: detailData.value.id,
      ...queryParams.value,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: Omit<HrmSalaryMonthEmployeeRecordPageReqVO, 'monthRecordId'>) {
  queryParams.value = {
    employeeName: data?.employeeName,
    jobNumber: data?.jobNumber,
    deptId: data?.deptId,
  }
  reload()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 重新加载列表 */
function reload() {
  pagingRef.value?.reload()
}

/** 查看员工工资明细 */
function handleEmployeeDetail(item: HrmSalaryMonthEmployeeRecordRespVO) {
  if (!item.monthRecordId || !item.employeeId) {
    return
  }
  uni.navigateTo({
    url: `/pages-hrm/salary/month-record/employee/detail/index?monthRecordId=${item.monthRecordId}&employeeId=${item.employeeId}`,
  })
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      :title="detailData.title || '历史工资表详情'"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 工资表概览 -->
    <view class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
      <view class="mb-12rpx flex items-start justify-between gap-16rpx">
        <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
          {{ formatHrmYearMonth(detailData.year, detailData.month) }}
        </view>
        <view class="shrink-0 text-26rpx text-[#999]">
          计薪 {{ detailData.employeeCount ?? 0 }} 人
        </view>
      </view>
      <view class="grid grid-cols-2 gap-16rpx">
        <view class="rounded-8rpx bg-[#f6ffed] px-16rpx py-16rpx">
          <view class="text-24rpx text-[#999]">
            应发工资
          </view>
          <view class="mt-8rpx text-30rpx text-[#52c41a] font-semibold">
            {{ formatYuan(detailData.expectedPaySalary) }}
          </view>
        </view>
        <view class="rounded-8rpx bg-[#e6f4ff] px-16rpx py-16rpx">
          <view class="text-24rpx text-[#999]">
            实发工资
          </view>
          <view class="mt-8rpx text-30rpx text-[#1677ff] font-semibold">
            {{ formatYuan(detailData.realPaySalary) }}
          </view>
        </view>
      </view>
      <view class="mt-16rpx text-26rpx text-[#666]">
        个人社保：{{ formatYuan(detailData.personalInsuranceAmount) }}
        <text class="mx-8rpx text-[#ddd]">|</text>
        个人公积金：{{ formatYuan(detailData.personalProvidentFundAmount) }}
      </view>
      <view class="mt-8rpx text-26rpx text-[#666]">
        个人所得税：{{ formatYuan(detailData.personalTax) }}
      </view>
      <view class="mt-8rpx text-26rpx text-[#666]">
        公司社保：{{ formatYuan(detailData.corporateInsuranceAmount) }}
        <text class="mx-8rpx text-[#ddd]">|</text>
        公司公积金：{{ formatYuan(detailData.corporateProvidentFundAmount) }}
      </view>
      <view class="mt-16rpx rounded-8rpx bg-[#e6f4ff] px-16rpx py-12rpx text-24rpx text-[#1677ff]">
        历史工资表已归档，仅可查询。
      </view>
    </view>

    <!-- 搜索 -->
    <view class="mt-16rpx">
      <SearchForm @search="handleQuery" @reset="handleReset" />
    </view>

    <!-- 员工工资列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无计薪员工"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleEmployeeDetail(item)"
        >
          <view class="mb-12rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.employeeName }}
            </view>
            <view class="shrink-0 text-28rpx text-[#1677ff] font-semibold">
              {{ formatYuan(item.realPaySalary) }}
            </view>
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">工号：</text>{{ item.jobNumber }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">部门：</text>{{ item.deptName }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">岗位：</text>{{ item.postName }}
          </view>
          <view class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">应发：</text>{{ formatYuan(item.expectedPaySalary) }}
            <text class="mx-8rpx text-[#ddd]">|</text>
            <text class="mr-8rpx text-[#999]">个税：</text>{{ formatYuan(item.personalTax) }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
